import mongoose from 'mongoose';

const waiterCallSchema = new mongoose.Schema(
  {
    tableNumber: { type: Number, required: true },
    tableLabel: { type: String, default: '' },
    reason: {
      type: String,
      enum: ['Call Waiter', 'Water & Cutlery', 'Request Bill', 'Table Assistance'],
      default: 'Call Waiter',
    },
    note: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'acknowledged', 'resolved'],
      default: 'pending',
    },
    acknowledgedBy: { type: String, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('WaiterCall', waiterCallSchema);
