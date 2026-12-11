import mongoose from 'mongoose';

const notificationLogSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['whatsapp', 'pos'],
      required: true,
    },
    eventType: {
      type: String,
      enum: ['new_order', 'eod_summary', 'pos_sync'],
      required: true,
    },
    recipient: { type: String, default: '' },
    message: { type: String, required: true },
    deliveryStatus: {
      type: String,
      enum: ['sent', 'simulated', 'failed'],
      default: 'simulated',
    },
    providerResponse: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('NotificationLog', notificationLogSchema);
