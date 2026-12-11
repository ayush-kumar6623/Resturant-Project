import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    orderNumber: { type: String, default: '' },
    tableNumber: { type: Number, required: true },
    guestName: { type: String, default: 'Guest' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    googleReviewClicked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Feedback', feedbackSchema);
