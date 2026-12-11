import 'dotenv/config';
import User from '../models/User.js';
import Table from '../models/Table.js';
import MenuItem from '../models/MenuItem.js';
import RestaurantSettings from '../models/RestaurantSettings.js';
import { connectDB } from '../config/db.js';

export async function ensureSeedData() {
  const existingSettings = await RestaurantSettings.findOne();
  if (!existingSettings) {
    await RestaurantSettings.create({
      restaurantName: process.env.RESTAURANT_NAME || 'Spice Garden Bistro',
      tagline: 'Scan, Order & Enjoy • Freshly Prepared to Your Table',
      address: '42 Culinary Avenue, Connaught Place, New Delhi',
      phone: '+91 98765 43210',
      gstin: '07AABCS1429B1ZS',
      taxRatePercent: Number(process.env.TAX_RATE_PERCENT || 5),
      upiId: 'spicegarden@okaxis',
      googleReviewUrl:
        process.env.GOOGLE_REVIEW_URL || 'https://g.page/r/your-google-place-id/review',
      whatsappMode: process.env.WHATSAPP_MODE || 'simulation',
      ownerWhatsappNumber: process.env.OWNER_WHATSAPP_NUMBER || '+919876543210',
      posSystemName: 'TablePulse Integrated POS',
    });
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await User.create([
      {
        name: 'Aarav Sharma (Owner)',
        email: 'owner@restaurant.com',
        password: 'password123',
        role: 'owner',
      },
      {
        name: 'Chef Vikram (Kitchen)',
        email: 'kitchen@restaurant.com',
        password: 'password123',
        role: 'kitchen',
      },
      {
        name: 'Rohan (Waiter)',
        email: 'waiter@restaurant.com',
        password: 'password123',
        role: 'waiter',
      },
    ]);
  }

  const tableCount = await Table.countDocuments();
  if (tableCount === 0) {
    const tables = Array.from({ length: 8 }, (_, idx) => {
      const num = idx + 1;
      return {
        tableNumber: num,
        label: `Table ${num}`,
        capacity: num % 2 === 0 ? 4 : 2,
        qrCodeSlug: `table-${num}`,
        status: 'available',
      };
    });
    await Table.insertMany(tables);
  }

  const menuCount = await MenuItem.countDocuments();
  if (menuCount === 0) {
    await MenuItem.insertMany([
      {
        name: 'Paneer Tikka Masala',
        category: 'Main Course',
        description: 'Char-grilled cottage cheese simmered in rich tomato butter gravy.',
        price: 340,
        isVeg: true,
        isBestseller: true,
        prepTimeMinutes: 16,
        stockQuantity: 40,
        lowStockThreshold: 8,
        imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&auto=format&fit=crop',
      },
      {
        name: 'Butter Chicken',
        category: 'Main Course',
        description: 'Classic tandoori chicken cooked in velvety makhani sauce.',
        price: 390,
        isVeg: false,
        isBestseller: true,
        prepTimeMinutes: 18,
        stockQuantity: 35,
        lowStockThreshold: 8,
        imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop',
      },
      {
        name: 'Crispy Veg Dimsums (6 pcs)',
        category: 'Starters',
        description: 'Steamed & pan-seared dumplings served with fiery chili garlic dip.',
        price: 220,
        isVeg: true,
        isBestseller: true,
        prepTimeMinutes: 12,
        stockQuantity: 45,
        lowStockThreshold: 10,
        imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&auto=format&fit=crop',
      },
      {
        name: 'Tandoori Chicken Wings',
        category: 'Starters',
        description: 'Smoky spiced wings glazed with mint coriander chutney.',
        price: 280,
        isVeg: false,
        isBestseller: false,
        prepTimeMinutes: 15,
        stockQuantity: 30,
        lowStockThreshold: 6,
        imageUrl: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=600&auto=format&fit=crop',
      },
      {
        name: 'Garlic Butter Naan',
        category: 'Breads & Rice',
        description: 'Fluffy tandoor-baked flatbread brushed with roasted garlic butter.',
        price: 75,
        isVeg: true,
        isBestseller: true,
        prepTimeMinutes: 7,
        stockQuantity: 90,
        lowStockThreshold: 15,
        imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop',
      },
      {
        name: 'Hyderabadi Veg Dum Biryani',
        category: 'Breads & Rice',
        description: 'Aromatic basmati rice layered with saffron, herbs & raita.',
        price: 295,
        isVeg: true,
        isBestseller: false,
        prepTimeMinutes: 15,
        stockQuantity: 28,
        lowStockThreshold: 6,
        imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop',
      },
      {
        name: 'Fresh Lime Mint Cooler',
        category: 'Beverages',
        description: 'Chilled sparkling limeade muddled with garden mint leaves.',
        price: 120,
        isVeg: true,
        isBestseller: false,
        prepTimeMinutes: 5,
        stockQuantity: 60,
        lowStockThreshold: 12,
        imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop',
      },
      {
        name: 'Classic Cold Coffee',
        category: 'Beverages',
        description: 'Rich espresso blended with chilled milk and vanilla gelato.',
        price: 165,
        isVeg: true,
        isBestseller: true,
        prepTimeMinutes: 6,
        stockQuantity: 45,
        lowStockThreshold: 10,
        imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&auto=format&fit=crop',
      },
      {
        name: 'Warm Gulab Jamun with Vanilla',
        category: 'Desserts',
        description: 'Soft cardamom-infused dumplings served warm with ice cream.',
        price: 150,
        isVeg: true,
        isBestseller: true,
        prepTimeMinutes: 8,
        stockQuantity: 32,
        lowStockThreshold: 8,
        imageUrl: 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=600&auto=format&fit=crop',
      },
    ]);
  }
}

if (process.argv[1]?.endsWith('seed.js')) {
  connectDB()
    .then(() => ensureSeedData())
    .then(() => {
      console.log('Database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
