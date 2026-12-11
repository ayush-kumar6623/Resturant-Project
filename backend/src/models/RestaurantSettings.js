import mongoose from 'mongoose';

const restaurantSettingsSchema = new mongoose.Schema(
  {
    restaurantName: { type: String, default: 'Spice Garden Bistro' },
    tagline: { type: String, default: 'Freshly Prepared • Scan, Order & Enjoy' },
    address: { type: String, default: 'MG Road, Sector 14, Gurugram' },
    phone: { type: String, default: '+91 98765 43210' },
    gstin: { type: String, default: '27AABCU9603R1ZM' },
    taxRatePercent: { type: Number, default: 5 },
    upiId: { type: String, default: 'spicegarden@upi' },
    googleReviewUrl: {
      type: String,
      default: 'https://g.page/r/your-google-place-id/review',
    },
    whatsappMode: {
      type: String,
      enum: ['simulation', 'twilio', 'meta'],
      default: 'simulation',
    },
    ownerWhatsappNumber: { type: String, default: '+919876543210' },
    posWebhookUrl: { type: String, default: '' },
    posSystemName: { type: String, default: 'Built-in TablePulse POS' },
  },
  { timestamps: true }
);

export default mongoose.model('RestaurantSettings', restaurantSettingsSchema);
