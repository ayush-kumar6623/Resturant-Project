import NotificationLog from '../models/NotificationLog.js';
import RestaurantSettings from '../models/RestaurantSettings.js';

async function dispatchWhatsappMessage(toNumber, text, eventType) {
  const settings = await RestaurantSettings.findOne();
  const mode = process.env.WHATSAPP_MODE || settings?.whatsappMode || 'simulation';
  const recipient = toNumber || process.env.OWNER_WHATSAPP_NUMBER || settings?.ownerWhatsappNumber || '+919876543210';

  let deliveryStatus = 'simulated';
  let providerResponse = 'Logged in simulation mode (configure Twilio or Meta Cloud API in .env for live delivery)';

  try {
    if (mode === 'twilio' && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
      const from = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
      const formattedTo = recipient.startsWith('whatsapp:') ? recipient : `whatsapp:${recipient}`;

      const body = new URLSearchParams({
        From: from,
        To: formattedTo,
        Body: text,
      });

      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });

      const data = await resp.json();
      if (resp.ok) {
        deliveryStatus = 'sent';
        providerResponse = `Twilio SID: ${data.sid}`;
      } else {
        deliveryStatus = 'failed';
        providerResponse = data.message || 'Twilio API error';
      }
    } else if (mode === 'meta' && process.env.META_WHATSAPP_TOKEN && process.env.META_WHATSAPP_PHONE_ID) {
      const cleanPhone = recipient.replace(/[^0-9]/g, '');
      const resp = await fetch(
        `https://graph.facebook.com/v20.0/${process.env.META_WHATSAPP_PHONE_ID}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.META_WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: cleanPhone,
            type: 'text',
            text: { body: text },
          }),
        }
      );

      const data = await resp.json();
      if (resp.ok) {
        deliveryStatus = 'sent';
        providerResponse = `Meta Message ID: ${data.messages?.[0]?.id || 'ok'}`;
      } else {
        deliveryStatus = 'failed';
        providerResponse = data.error?.message || 'Meta Cloud API error';
      }
    }
  } catch (err) {
    deliveryStatus = 'failed';
    providerResponse = err.message;
  }

  const log = await NotificationLog.create({
    channel: 'whatsapp',
    eventType,
    recipient,
    message: text,
    deliveryStatus,
    providerResponse,
  });

  return log;
}

export async function sendNewOrderWhatsappAlert(order) {
  const itemsText = order.items
    .map((item) => `• ${item.name} x${item.quantity} (₹${item.price * item.quantity})`)
    .join('\n');

  const text = [
    `🛎️ *New QR Order: ${order.orderNumber}*`,
    `Table: *Table ${order.tableNumber}* (${order.guestName || 'Guest'})`,
    `Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})`,
    `Est. Ready: ${order.estimatedMinutes} mins`,
    '',
    itemsText,
    '',
    `*Total: ₹${order.totalAmount.toFixed(2)}*`,
  ].join('\n');

  return dispatchWhatsappMessage(null, text, 'new_order');
}

export async function sendEndOfDaySummaryWhatsapp(summary) {
  const topItemsText =
    summary.topItems.length > 0
      ? summary.topItems.map((i, idx) => `${idx + 1}. ${i.name} (${i.quantity} sold)`).join('\n')
      : 'No items sold today.';

  const text = [
    `📊 *End-of-Day Sales Summary (${summary.date})*`,
    `Total Orders: *${summary.totalOrders}*`,
    `Total Revenue: *₹${summary.totalRevenue.toFixed(2)}*`,
    `Paid Orders: ${summary.paidOrders} | Pending: ${summary.pendingOrders}`,
    `Online: ₹${summary.byPaymentMethod.online.toFixed(2)} | Table: ₹${summary.byPaymentMethod.table.toFixed(2)} | Counter: ₹${summary.byPaymentMethod.counter.toFixed(2)}`,
    `Avg Rating: ${summary.avgRating ? `${summary.avgRating}/5 ⭐` : 'N/A'}`,
    '',
    `*Top Selling Items:*`,
    topItemsText,
  ].join('\n');

  return dispatchWhatsappMessage(null, text, 'eod_summary');
}
