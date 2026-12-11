import express from 'express';
import RestaurantSettings from '../models/RestaurantSettings.js';
import NotificationLog from '../models/NotificationLog.js';
import { protect, authorize } from '../middleware/auth.js';
import { generateDailySummary } from '../services/summaryService.js';
import { sendEndOfDaySummaryWhatsapp } from '../services/whatsappService.js';

const router = express.Router();

// Public settings (restaurant name, tax rate, Google review URL, UPI ID)
router.get('/settings', async (req, res) => {
  try {
    let settings = await RestaurantSettings.findOne();
    if (!settings) {
      settings = await RestaurantSettings.create({});
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/settings', protect, authorize('owner'), async (req, res) => {
  try {
    let settings = await RestaurantSettings.findOne();
    if (!settings) {
      settings = await RestaurantSettings.create(req.body);
    } else {
      Object.assign(settings, req.body);
      await settings.save();
    }
    res.json(settings);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/summary', protect, authorize('owner', 'cashier'), async (req, res) => {
  try {
    const summary = await generateDailySummary(req.query.date);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/eod-whatsapp', protect, authorize('owner'), async (req, res) => {
  try {
    const summary = await generateDailySummary(req.body?.date);
    const log = await sendEndOfDaySummaryWhatsapp(summary);
    req.io.emit('notification:new', log);
    res.json({ summary, log });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/logs', protect, authorize('owner'), async (req, res) => {
  try {
    const logs = await NotificationLog.find().sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
