import Order from '../models/Order.js';
import Feedback from '../models/Feedback.js';
import MenuItem from '../models/MenuItem.js';

export async function generateDailySummary(dateStr) {
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  const start = new Date(targetDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(targetDate);
  end.setHours(23, 59, 59, 999);

  const orders = await Order.find({
    createdAt: { $gte: start, $lte: end },
    status: { $ne: 'cancelled' },
  });

  const feedbacks = await Feedback.find({
    createdAt: { $gte: start, $lte: end },
  });

  const lowStockItems = await MenuItem.find({
    trackStock: true,
    $expr: { $lte: ['$stockQuantity', '$lowStockThreshold'] },
  }).select('name category stockQuantity lowStockThreshold unit');

  const itemSales = {};
  let totalRevenue = 0;
  let paidOrders = 0;
  let pendingOrders = 0;
  const byPaymentMethod = { online: 0, table: 0, counter: 0 };

  for (const ord of orders) {
    totalRevenue += ord.totalAmount;
    if (ord.paymentStatus === 'paid') {
      paidOrders += 1;
    } else {
      pendingOrders += 1;
    }
    if (byPaymentMethod[ord.paymentMethod] !== undefined) {
      byPaymentMethod[ord.paymentMethod] += ord.totalAmount;
    }
    for (const item of ord.items) {
      if (!itemSales[item.name]) {
        itemSales[item.name] = { name: item.name, quantity: 0, revenue: 0 };
      }
      itemSales[item.name].quantity += item.quantity;
      itemSales[item.name].revenue += item.price * item.quantity;
    }
  }

  const topItems = Object.values(itemSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const avgRating =
    feedbacks.length > 0
      ? Number((feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(1))
      : null;

  return {
    date: start.toISOString().slice(0, 10),
    totalOrders: orders.length,
    totalRevenue,
    paidOrders,
    pendingOrders,
    byPaymentMethod,
    topItems,
    feedbackCount: feedbacks.length,
    avgRating,
    lowStockCount: lowStockItems.length,
    lowStockItems,
  };
}
