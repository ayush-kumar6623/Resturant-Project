import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    isVeg: { type: Boolean, default: true },
    isBestseller: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    prepTimeMinutes: { type: Number, default: 15, min: 1 },
    imageUrl: { type: String, default: '' },
    trackStock: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: 50, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    unit: { type: String, default: 'portions' },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', menuItemSchema);
