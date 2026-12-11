import express from 'express';
import MenuItem from '../models/MenuItem.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.availableOnly === 'true') {
      filter.isAvailable = true;
    }
    const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorize('owner'), async (req, res) => {
  try {
    const item = await MenuItem.create(req.body);
    req.io.emit('menu:updated', item);
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorize('owner', 'kitchen'), async (req, res) => {
  try {
    const update = { ...req.body };
    if (typeof update.stockQuantity === 'number' && update.stockQuantity > 0 && update.isAvailable === undefined) {
      update.isAvailable = true;
    }
    const item = await MenuItem.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ message: 'Menu item not found' });
    req.io.emit('menu:updated', item);
    res.json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorize('owner'), async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Menu item not found' });
    req.io.emit('menu:deleted', { id: req.params.id });
    res.json({ message: 'Menu item deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
