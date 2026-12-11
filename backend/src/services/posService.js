import NotificationLog from '../models/NotificationLog.js';
import RestaurantSettings from '../models/RestaurantSettings.js';

export async function syncOrderToPOS(order) {
  const settings = await RestaurantSettings.findOne();
  const webhookUrl = process.env.POS_WEBHOOK_URL || settings?.posWebhookUrl || '';
  const posReceiptNumber = `POS-${order.orderNumber}`;

  if (!webhookUrl) {
    await NotificationLog.create({
      channel: 'pos',
      eventType: 'pos_sync',
      recipient: settings?.posSystemName || 'Built-in TablePulse POS',
      message: `Generated local GST POS receipt ${posReceiptNumber} for Table ${order.tableNumber} (₹${order.totalAmount.toFixed(2)})`,
      deliveryStatus: 'simulated',
      providerResponse: 'Recorded in built-in POS ledger',
    });

    return {
      posSyncStatus: 'local_only',
      posReceiptNumber,
    };
  }

  try {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.POS_API_KEY ? { 'x-api-key': process.env.POS_API_KEY } : {}),
      },
      body: JSON.stringify({
        event: 'order.created',
        posReceiptNumber,
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        items: order.items,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
      }),
    });

    const deliveryStatus = resp.ok ? 'sent' : 'failed';
    await NotificationLog.create({
      channel: 'pos',
      eventType: 'pos_sync',
      recipient: webhookUrl,
      message: `Synced ${order.orderNumber} to external POS (${resp.status})`,
      deliveryStatus,
      providerResponse: `HTTP ${resp.status}`,
    });

    return {
      posSyncStatus: resp.ok ? 'synced' : 'failed',
      posReceiptNumber,
    };
  } catch (err) {
    await NotificationLog.create({
      channel: 'pos',
      eventType: 'pos_sync',
      recipient: webhookUrl,
      message: `POS webhook sync failed for ${order.orderNumber}: ${err.message}`,
      deliveryStatus: 'failed',
      providerResponse: err.message,
    });

    return {
      posSyncStatus: 'failed',
      posReceiptNumber,
    };
  }
}
