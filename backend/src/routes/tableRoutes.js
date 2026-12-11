import express from 'express';
import QRCode from 'qrcode';
import Table from '../models/Table.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    res.json(tables);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/lookup/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    const isNum = /^\d+$/.test(identifier);
    const table = await Table.findOne(
      isNum ? { tableNumber: Number(identifier) } : { qrCodeSlug: identifier }
    );
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json(table);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/qrcode', async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found' });

    const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
    const targetUrl = `${clientBase}/menu/${table.tableNumber}`;
    const dataUrl = await QRCode.toDataURL(targetUrl, { width: 420, margin: 2 });
    res.json({ tableNumber: table.tableNumber, url: targetUrl, dataUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorize('owner'), async (req, res) => {
  try {
    const { tableNumber, label, capacity } = req.body;
    const num = Number(tableNumber);
    if (!num || num < 1) {
      return res.status(400).json({ message: 'Valid tableNumber is required' });
    }

    const exists = await Table.findOne({ tableNumber: num });
    if (exists) {
      return res.status(409).json({ message: `Table ${num} already exists` });
    }

    const table = await Table.create({
      tableNumber: num,
      label: label || `Table ${num}`,
      capacity: Number(capacity) || 4,
      qrCodeSlug: `table-${num}`,
    });

    req.io.emit('table:updated', table);
    res.status(201).json(table);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorize('owner', 'waiter', 'cashier'), async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!table) return res.status(404).json({ message: 'Table not found' });
    req.io.emit('table:updated', table);
    res.json(table);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorize('owner'), async (req, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found' });
    req.io.emit('table:deleted', { id: req.params.id });
    res.json({ message: 'Table deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
