import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema(
  {
    tableNumber: { type: Number, required: true, unique: true },
    label: { type: String, required: true },
    capacity: { type: Number, default: 4 },
    qrCodeSlug: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['available', 'occupied', 'bill_requested'],
      default: 'available',
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Table', tableSchema);
