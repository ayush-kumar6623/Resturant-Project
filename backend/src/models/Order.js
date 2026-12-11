import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    prepTimeMinutes: { type: Number, default: 15 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    tableNumber: { type: Number, required: true },
    tableLabel: { type: String, default: '' },
    guestName: { type: String, default: 'Guest' },
    guestPhone: { type: String, default: '' },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    taxAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'preparing', 'ready', 'served', 'cancelled'],
      default: 'confirmed',
    },
    estimatedMinutes: { type: Number, default: 15 },
    estimatedReadyAt: { type: Date },
    paymentMethod: {
      type: String,
      enum: ['online', 'table', 'counter'],
      default: 'table',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    paymentReference: { type: String, default: '' },
    posSyncStatus: {
      type: String,
      enum: ['synced', 'pending', 'failed', 'local_only'],
      default: 'local_only',
    },
    posReceiptNumber: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
