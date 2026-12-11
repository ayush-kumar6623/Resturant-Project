import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  Printer,
  QrCode,
  Send,
  Settings,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../api/client';
import { getSocket } from '../api/socket';
import { useAuth } from '../context/AuthContext';

export default function OwnerDashboardPage() {
  const { user, login, logout } = useAuth();
  const [tab, setTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [tables, setTables] = useState([]);
  const [logs, setLogs] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [settings, setSettings] = useState(null);
  const [toast, setToast] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  // New Menu Item form
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Main Course',
    description: '',
    price: 250,
    isVeg: true,
    prepTimeMinutes: 15,
    stockQuantity: 40,
    lowStockThreshold: 8,
  });

  // New Table form
  const [newTableNum, setNewTableNum] = useState('');
  const [newTableCap, setNewTableCap] = useState(4);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  async function loadDashboard() {
    if (!user || (user.role !== 'owner' && user.role !== 'cashier')) return;
    try {
      const [sumRes, ordRes, menuRes, tblRes, logRes, fbRes, setRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/orders'),
        api.get('/menu'),
        api.get('/tables'),
        api.get('/dashboard/logs'),
        api.get('/feedback'),
        api.get('/dashboard/settings'),
      ]);
      setSummary(sumRes.data);
      setOrders(ordRes.data);
      setMenu(menuRes.data);
      setTables(tblRes.data);
      setLogs(logRes.data);
      setFeedbacks(fbRes.data);
      setSettings(setRes.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Error loading dashboard');
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    const refresh = () => loadDashboard();

    socket.on('order:new', refresh);
    socket.on('order:updated', refresh);
    socket.on('menu:updated', refresh);
    socket.on('table:updated', refresh);
    socket.on('notification:new', refresh);
    socket.on('feedback:new', refresh);

    return () => {
      socket.off('order:new', refresh);
      socket.off('order:updated', refresh);
      socket.off('menu:updated', refresh);
      socket.off('table:updated', refresh);
      socket.off('notification:new', refresh);
      socket.off('feedback:new', refresh);
    };
  }, [user]);

  if (!user || (user.role !== 'owner' && user.role !== 'cashier')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 text-white">
        <div className="max-w-md w-full rounded-2xl border border-white/10 bg-slate-900 p-7 text-center space-y-4">
          <UtensilsCrossed className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="text-xl font-bold">Owner Dashboard Access Required</h1>
          <p className="text-sm text-slate-400">
            Sign in as Owner to view Orders, Menu, Stock, QR Codes, POS &amp; WhatsApp Reports.
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => login('owner@restaurant.com', 'password123')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <LogIn className="h-4 w-4" /> 1-Click Owner Demo Login
            </button>
            <Link to="/login" className="text-xs text-slate-300 hover:underline">
              Or sign in manually
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function handleAddMenuItem(e) {
    e.preventDefault();
    try {
      await api.post('/menu', {
        ...newItem,
        price: Number(newItem.price),
        prepTimeMinutes: Number(newItem.prepTimeMinutes),
        stockQuantity: Number(newItem.stockQuantity),
        lowStockThreshold: Number(newItem.lowStockThreshold),
      });
      setNewItem({
        name: '',
        category: 'Main Course',
        description: '',
        price: 250,
        isVeg: true,
        prepTimeMinutes: 15,
        stockQuantity: 40,
        lowStockThreshold: 8,
      });
      showToast('Menu item added!');
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add item');
    }
  }

  async function updateMenuItem(id, patch) {
    await api.patch(`/menu/${id}`, patch);
    loadDashboard();
  }

  async function deleteMenuItem(id) {
    await api.delete(`/menu/${id}`);
    loadDashboard();
  }

  async function handleAddTable(e) {
    e.preventDefault();
    if (!newTableNum) return;
    try {
      await api.post('/tables', {
        tableNumber: Number(newTableNum),
        label: `Table ${newTableNum}`,
        capacity: Number(newTableCap) || 4,
      });
      setNewTableNum('');
      showToast('Table added with QR code!');
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add table');
    }
  }

  async function handleSendEodWhatsapp() {
    const { data } = await api.post('/dashboard/eod-whatsapp');
    showToast(`End-of-Day WhatsApp summary triggered (${data.log.deliveryStatus})!`);
    loadDashboard();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    await api.patch('/dashboard/settings', settings);
    showToast('Settings saved!');
  }

  async function markPaid(orderId) {
    await api.patch(`/orders/${orderId}/payment`, { paymentStatus: 'paid' });
    showToast('Payment marked as PAID');
    loadDashboard();
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'orders', label: 'Orders & POS', icon: ClipboardList },
    { id: 'menu', label: 'Menu & Stock', icon: UtensilsCrossed },
    { id: 'tables', label: 'Table QRs', icon: QrCode },
    { id: 'integrations', label: 'WhatsApp & Reviews', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {settings?.restaurantName || 'Restaurant'} — Owner POS &amp; Control Center
            </h1>
            <p className="text-xs text-slate-500">Signed in as {user.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/kitchen"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
            >
              Kitchen Screen
            </Link>
            <Link
              to="/waiter"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
            >
              Waiter Screen
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'border-amber-500 text-amber-700'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 space-y-6">
        {toast && (
          <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow">
            {toast}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && summary && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Today&apos;s Sales</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  ₹{summary.totalRevenue.toFixed(2)}
                </div>
                <div className="mt-1 text-xs text-emerald-600">
                  {summary.paidOrders} paid • {summary.pendingOrders} pending
                </div>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Total Orders Today</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">{summary.totalOrders}</div>
                <div className="mt-1 text-xs text-slate-500">
                  Online: ₹{summary.byPaymentMethod.online.toFixed(0)} | Table: ₹{summary.byPaymentMethod.table.toFixed(0)} | Counter: ₹{summary.byPaymentMethod.counter.toFixed(0)}
                </div>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Guest Rating</div>
                <div className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-slate-900">
                  {summary.avgRating || '—'} <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                </div>
                <div className="mt-1 text-xs text-slate-500">{summary.feedbackCount} reviews today</div>
              </div>
              <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Stock Alerts</div>
                <div className="mt-1 text-2xl font-extrabold text-rose-600">{summary.lowStockCount}</div>
                <div className="mt-1 text-xs text-slate-500">Items at or below threshold</div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl bg-white p-5 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-slate-900">Top Selling Dishes Today</h2>
                  <button
                    onClick={handleSendEodWhatsapp}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Send className="h-3.5 w-3.5" /> Send EOD WhatsApp Summary
                  </button>
                </div>
                {summary.topItems.length === 0 ? (
                  <p className="text-sm text-slate-400">No orders placed yet today.</p>
                ) : (
                  <ul className="space-y-2">
                    {summary.topItems.map((it) => (
                      <li key={it.name} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                        <span className="font-medium text-slate-800">{it.name}</span>
                        <span className="text-slate-600">
                          {it.quantity} sold • <strong>₹{it.revenue.toFixed(0)}</strong>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 border border-slate-200">
                <h2 className="font-bold text-slate-900 mb-4">Low Stock Items</h2>
                {summary.lowStockItems.length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> All inventory items are well stocked!
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {summary.lowStockItems.map((item) => (
                      <li
                        key={item._id}
                        className="flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <AlertTriangle className="h-4 w-4" /> {item.name}
                        </span>
                        <span className="font-bold">
                          {item.stockQuantity} {item.unit} left
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ORDERS & POS TAB */}
        {tab === 'orders' && (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Order / POS #</th>
                    <th className="px-4 py-3">Table</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total (incl. GST)</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Kitchen Status</th>
                    <th className="px-4 py-3">POS Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{ord.orderNumber}</div>
                        <div className="text-[11px] text-slate-400">
                          {ord.posReceiptNumber || 'Syncing POS'} ({ord.posSyncStatus})
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold">Table #{ord.tableNumber}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="px-4 py-3 font-bold">₹{ord.totalAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-xs">
                        <span className="uppercase font-semibold">{ord.paymentMethod}</span>{' '}
                        <span
                          className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            ord.paymentStatus === 'paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase">
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 flex gap-2">
                        {ord.paymentStatus !== 'paid' && (
                          <button
                            onClick={() => markPaid(ord._id)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          onClick={() => setReceiptOrder(ord)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                        >
                          <Printer className="h-3.5 w-3.5" /> Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU & STOCK TAB */}
        {tab === 'menu' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleAddMenuItem}
              className="rounded-2xl bg-white p-5 border border-slate-200 space-y-3 h-fit"
            >
              <h2 className="font-bold text-slate-900">Add New Dish &amp; Stock</h2>
              <input
                type="text"
                placeholder="Dish Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Category"
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="number"
                  placeholder="Price ₹"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <textarea
                placeholder="Short description"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                rows={2}
              />
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-500">Prep (mins)</span>
                  <input
                    type="number"
                    value={newItem.prepTimeMinutes}
                    onChange={(e) => setNewItem({ ...newItem, prepTimeMinutes: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Stock Qty</span>
                  <input
                    type="number"
                    value={newItem.stockQuantity}
                    onChange={(e) => setNewItem({ ...newItem, stockQuantity: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Low Alert</span>
                  <input
                    type="number"
                    value={newItem.lowStockThreshold}
                    onChange={(e) => setNewItem({ ...newItem, lowStockThreshold: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newItem.isVeg}
                  onChange={(e) => setNewItem({ ...newItem, isVeg: e.target.checked })}
                />
                Vegetarian Dish
              </label>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> Add Menu Item
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {menu.map((item) => {
                const low = item.trackStock && item.stockQuantity <= item.lowStockThreshold;
                return (
                  <div
                    key={item._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{item.name}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {item.category}
                        </span>
                        {low && (
                          <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                            LOW STOCK
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        ₹{item.price} • Prep ~{item.prepTimeMinutes}m • Stock:{' '}
                        <strong>{item.stockQuantity}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateMenuItem(item._id, { stockQuantity: item.stockQuantity + 10, isAvailable: true })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                      >
                        +10 Stock
                      </button>
                      <button
                        onClick={() => updateMenuItem(item._id, { isAvailable: !item.isAvailable })}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          item.isAvailable
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Sold Out'}
                      </button>
                      <button
                        onClick={() => deleteMenuItem(item._id)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TABLE QR CODES TAB */}
        {tab === 'tables' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddTable}
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 border border-slate-200"
            >
              <input
                type="number"
                placeholder="New Table # (e.g. 9)"
                value={newTableNum}
                onChange={(e) => setNewTableNum(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                placeholder="Seats"
                value={newTableCap}
                onChange={(e) => setNewTableCap(e.target.value)}
                className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> Generate Table QR
              </button>
            </form>

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {tables.map((t) => {
                const qrUrl = `${window.location.origin}/menu/${t.tableNumber}`;
                return (
                  <div
                    key={t._id}
                    className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs"
                  >
                    <h3 className="font-bold text-slate-900">{t.label}</h3>
                    <p className="text-xs text-slate-400 mb-3">Seats: {t.capacity}</p>
                    <div className="rounded-xl border border-slate-100 bg-white p-3">
                      <QRCodeSVG value={qrUrl} size={140} />
                    </div>
                    <p className="mt-2 break-all text-[10px] text-slate-400">{qrUrl}</p>
                    <Link
                      to={`/menu/${t.tableNumber}`}
                      className="mt-3 w-full rounded-lg bg-slate-900 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Open Guest Menu
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* WHATSAPP, POS LOGS & REVIEWS TAB */}
        {tab === 'integrations' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">WhatsApp &amp; POS Activity Logs</h2>
                <button
                  onClick={handleSendEodWhatsapp}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Trigger EOD WhatsApp
                </button>
              </div>
              <div className="space-y-2 max-h-[460px] overflow-y-auto">
                {logs.map((l) => (
                  <div key={l._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="uppercase text-slate-700">
                        {l.channel} • {l.eventType.replace('_', ' ')}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                          l.deliveryStatus === 'sent'
                            ? 'bg-emerald-100 text-emerald-700'
                            : l.deliveryStatus === 'simulated'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {l.deliveryStatus}
                      </span>
                    </div>
                    <pre className="mt-1.5 whitespace-pre-wrap font-sans text-slate-600">
                      {l.message}
                    </pre>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {new Date(l.createdAt).toLocaleString()} • {l.providerResponse}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-3">
              <h2 className="font-bold text-slate-900">Guest Feedback &amp; Google Reviews</h2>
              <div className="space-y-2 max-h-[460px] overflow-y-auto">
                {feedbacks.length === 0 ? (
                  <p className="text-sm text-slate-400">No guest reviews submitted yet.</p>
                ) : (
                  feedbacks.map((f) => (
                    <div key={f._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          Table #{f.tableNumber} • {f.guestName}
                        </span>
                        <span className="font-bold text-amber-600">{f.rating} ★</span>
                      </div>
                      {f.comment && <p className="mt-1 text-xs text-slate-600">{f.comment}</p>}
                      {f.googleReviewClicked && (
                        <span className="mt-1 inline-block rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          Tapped 1-Tap Google Review
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-2xl bg-white p-6 border border-slate-200 space-y-4"
          >
            <h2 className="font-bold text-slate-900">Restaurant, WhatsApp &amp; POS Settings</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-600 space-y-1">
                <span>Restaurant Name</span>
                <input
                  type="text"
                  value={settings.restaurantName}
                  onChange={(e) => setSettings({ ...settings, restaurantName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-slate-600 space-y-1">
                <span>GST / Tax %</span>
                <input
                  type="number"
                  value={settings.taxRatePercent}
                  onChange={(e) => setSettings({ ...settings, taxRatePercent: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-slate-600 space-y-1">
                <span>UPI ID (Online Pay)</span>
                <input
                  type="text"
                  value={settings.upiId}
                  onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-slate-600 space-y-1">
                <span>Owner WhatsApp Number</span>
                <input
                  type="text"
                  value={settings.ownerWhatsappNumber}
                  onChange={(e) => setSettings({ ...settings, ownerWhatsappNumber: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-600 space-y-1">
              <span>Google Review Link (1-Tap Redirect)</span>
              <input
                type="url"
                value={settings.googleReviewUrl}
                onChange={(e) => setSettings({ ...settings, googleReviewUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 space-y-1">
              <span>External Billing / POS Webhook URL (Optional)</span>
              <input
                type="url"
                placeholder="https://your-pos.example.com/webhook/orders"
                value={settings.posWebhookUrl || ''}
                onChange={(e) => setSettings({ ...settings, posWebhookUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Save Settings
            </button>
          </form>
        )}
      </main>

      {/* GST POS Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <div className="text-base font-bold">{settings?.restaurantName || 'Restaurant'}</div>
              <div>{settings?.address}</div>
              <div>GSTIN: {settings?.gstin}</div>
              <div className="mt-1 font-bold">
                {receiptOrder.posReceiptNumber || receiptOrder.orderNumber} • Table #{receiptOrder.tableNumber}
              </div>
            </div>
            <div className="my-3 space-y-1.5 border-b border-dashed border-slate-300 pb-3">
              {receiptOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {it.quantity}x {it.name}
                  </span>
                  <span>₹{(it.price * it.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{receiptOrder.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST</span>
                <span>₹{receiptOrder.taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-200">
                <span>GRAND TOTAL</span>
                <span>₹{receiptOrder.totalAmount.toFixed(2)}</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2 font-sans">
              <button
                onClick={() => window.print()}
                className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
              >
                Print Receipt
              </button>
              <button
                onClick={() => setReceiptOrder(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
