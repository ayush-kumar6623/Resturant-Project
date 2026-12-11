import express from 'express';
import Feedback from '../models/Feedback.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 }).limit(100);
    res.json(feedbacks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { orderId, orderNumber, tableNumber, guestName, rating, comment, googleReviewClicked } = req.body;
    if (!tableNumber || !rating) {
      return res.status(400).json({ message: 'tableNumber and rating are required' });
    }

    const feedback = await Feedback.create({
      orderId: orderId || undefined,
      orderNumber: orderNumber || '',
      tableNumber: Number(tableNumber),
      guestName: guestName || 'Guest',
      rating: Number(rating),
      comment: comment || '',
      googleReviewClicked: Boolean(googleReviewClicked),
    });

    req.io.emit('feedback:new', feedback);
    res.status(201).json(feedback);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
