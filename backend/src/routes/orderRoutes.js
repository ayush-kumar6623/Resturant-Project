import express from 'express';
import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import Table from '../models/Table.js';
import RestaurantSettings from '../models/RestaurantSettings.js';
import { protect, authorize } from '../middleware/auth.js';
import { sendNewOrderWhatsappAlert } from '../services/whatsappService.js';
import { syncOrderToPOS } from '../services/posService.js';

const router = express.Router();

// Get all orders (staff/owner) or filter by tableNumber (guest live status)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.tableNumber) {
      filter.tableNumber = Number(req.query.tableNumber);
    }
    if (req.query.activeOnly === 'true') {
      filter.status = { $nin: ['served', 'cancelled'] };
    }
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Guest or POS places a new order
router.post('/', async (req, res) => {
  try {
    const { tableNumber, guestName, guestPhone, items, paymentMethod = 'table', paymentReference } = req.body;

    if (!tableNumber || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Table number and at least one item are required' });
    }

    const settings = await RestaurantSettings.findOne();
    const taxRate = settings?.taxRatePercent ?? Number(process.env.TAX_RATE_PERCENT || 5);

    const populatedItems = [];
    let subtotal = 0;
    let maxPrepTime = 10;

    for (const reqItem of items) {
      const dbItem = await MenuItem.findById(reqItem.menuItemId);
      if (!dbItem || !dbItem.isAvailable) {
        return res.status(400).json({ message: `Item unavailable: ${reqItem.name || reqItem.menuItemId}` });
      }
      const qty = Math.max(1, Number(reqItem.quantity) || 1);

      if (dbItem.trackStock && dbItem.stockQuantity < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${dbItem.name} (${dbItem.stockQuantity} left)`,
        });
      }

      populatedItems.push({
        menuItemId: dbItem._id,
        name: dbItem.name,
        price: dbItem.price,
        quantity: qty,
        prepTimeMinutes: dbItem.prepTimeMinutes,
        notes: reqItem.notes || '',
      });

      subtotal += dbItem.price * qty;
      if (dbItem.prepTimeMinutes > maxPrepTime) {
        maxPrepTime = dbItem.prepTimeMinutes;
      }

      if (dbItem.trackStock) {
        dbItem.stockQuantity = Math.max(0, dbItem.stockQuantity - qty);
        if (dbItem.stockQuantity === 0) {
          dbItem.isAvailable = false;
        }
        await dbItem.save();
        req.io.emit('menu:updated', dbItem);
      }
    }

    // Add slight kitchen load buffer based on active kitchen orders
    const activeKitchenCount = await Order.countDocuments({
      status: { $in: ['confirmed', 'preparing'] },
    });
    const estimatedMinutes = maxPrepTime + Math.min(15, activeKitchenCount * 2);
    const estimatedReadyAt = new Date(Date.now() + estimatedMinutes * 60 * 1000);

    const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));
    const orderNumber = `ORD-${Date.now().toString().slice(-5)}${Math.floor(Math.random() * 9 + 1)}`;

    const isOnlinePaid = paymentMethod === 'online' && Boolean(paymentReference);

    const order = await Order.create({
      orderNumber,
      tableNumber: Number(tableNumber),
      tableLabel: `Table ${tableNumber}`,
      guestName: guestName?.trim() || 'Guest',
      guestPhone: guestPhone?.trim() || '',
      items: populatedItems,
      subtotal,
      taxAmount,
      totalAmount,
      status: 'confirmed',
      estimatedMinutes,
      estimatedReadyAt,
      paymentMethod,
      paymentStatus: isOnlinePaid ? 'paid' : 'pending',
      paymentReference: paymentReference || '',
    });

    // Update table status to occupied
    const table = await Table.findOneAndUpdate(
      { tableNumber: Number(tableNumber) },
      { status: 'occupied' },
      { new: true }
    );
    if (table) {
      req.io.emit('table:updated', table);
    }

    // Sync to POS & fire WhatsApp alert asynchronously without blocking guest confirmation
    syncOrderToPOS(order)
      .then(async (posResult) => {
        order.posSyncStatus = posResult.posSyncStatus;
        order.posReceiptNumber = posResult.posReceiptNumber;
        await order.save();
        req.io.emit('order:updated', order);
      })
      .catch((err) => console.error('POS sync error:', err));

    sendNewOrderWhatsappAlert(order)
      .then((log) => {
        req.io.emit('notification:new', log);
      })
      .catch((err) => console.error('WhatsApp alert error:', err));

    req.io.emit('order:new', order);
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update order status (Kitchen / Owner / Waiter)
router.patch('/:id/status', protect, authorize('owner', 'kitchen', 'waiter', 'cashier'), async (req, res) => {
  try {
    const { status, estimatedMinutes } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (status) order.status = status;
    if (estimatedMinutes) {
      order.estimatedMinutes = Number(estimatedMinutes);
      order.estimatedReadyAt = new Date(Date.now() + order.estimatedMinutes * 60 * 1000);
    }
    await order.save();

    if (status === 'served') {
      const remainingActive = await Order.countDocuments({
        tableNumber: order.tableNumber,
        status: { $nin: ['served', 'cancelled'] },
      });
      if (remainingActive === 0 && order.paymentStatus === 'paid') {
        const tbl = await Table.findOneAndUpdate(
          { tableNumber: order.tableNumber },
          { status: 'available' },
          { new: true }
        );
        if (tbl) req.io.emit('table:updated', tbl);
      }
    }

    req.io.emit('order:updated', order);
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update payment method / mark paid (Guest online checkout or Owner/Cashier/Waiter)
router.patch('/:id/payment', async (req, res) => {
  try {
    const { paymentMethod, paymentStatus, paymentReference } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (paymentMethod) order.paymentMethod = paymentMethod;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (paymentReference !== undefined) order.paymentReference = paymentReference;
    await order.save();

    if (order.paymentStatus === 'paid' && order.status === 'served') {
      const tbl = await Table.findOneAndUpdate(
        { tableNumber: order.tableNumber },
        { status: 'available' },
        { new: true }
      );
      if (tbl) req.io.emit('table:updated', tbl);
    }

    req.io.emit('order:updated', order);
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
