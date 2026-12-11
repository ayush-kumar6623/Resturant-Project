import express from 'express';
import WaiterCall from '../models/WaiterCall.js';
import Table from '../models/Table.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.status = { $ne: 'resolved' };
    }
    const calls = await WaiterCall.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json(calls);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { tableNumber, reason = 'Call Waiter', note = '' } = req.body;
    if (!tableNumber) {
      return res.status(400).json({ message: 'tableNumber is required' });
    }

    const call = await WaiterCall.create({
      tableNumber: Number(tableNumber),
      tableLabel: `Table ${tableNumber}`,
      reason,
      note,
      status: 'pending',
    });

    if (reason === 'Request Bill') {
      const tbl = await Table.findOneAndUpdate(
        { tableNumber: Number(tableNumber) },
        { status: 'bill_requested' },
        { new: true }
      );
      if (tbl) req.io.emit('table:updated', tbl);
    }

    req.io.emit('waiter:call', call);
    res.status(201).json(call);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorize('owner', 'waiter', 'cashier'), async (req, res) => {
  try {
    const { status } = req.body;
    const update = { status };
    if (status === 'acknowledged') {
      update.acknowledgedBy = req.user.name;
    }
    if (status === 'resolved') {
      update.resolvedAt = new Date();
    }

    const call = await WaiterCall.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!call) return res.status(404).json({ message: 'Waiter call not found' });

    req.io.emit('waiter:updated', call);
    res.json(call);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
