import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import api from '../api/client';
import { getSocket } from '../api/socket';

const STATUS_STEPS = ['confirmed', 'preparing', 'ready', 'served'];

export default function GuestMenuPage() {
  const { tableNumber } = useParams();
  const tableNum = Number(tableNumber) || 1;

  const [settings, setSettings] = useState(null);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [category, setCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState({});
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [cartOpen, setCartOpen] = useState(false);
  const [waiterOpen, setWaiterOpen] = useState(false);
  const [waiterToast, setWaiterToast] = useState('');
  const [placing, setPlacing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Feedback state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  async function fetchInitial() {
    try {
      const [sRes, mRes, oRes] = await Promise.all([
        api.get('/dashboard/settings'),
        api.get('/menu'),
        api.get(`/orders?tableNumber=${tableNum}`),
      ]);
      setSettings(sRes.data);
      setMenu(mRes.data);
      setOrders(oRes.data);
    } catch (err) {
      setErrorMsg('Unable to load menu. Please refresh.');
    }
  }

  useEffect(() => {
    fetchInitial();
    const socket = getSocket();
    socket.emit('join:table', tableNum);

    const onMenuUpdated = (updatedItem) => {
      setMenu((prev) => {
        const exists = prev.some((i) => i._id === updatedItem._id);
        return exists
          ? prev.map((i) => (i._id === updatedItem._id ? updatedItem : i))
          : [...prev, updatedItem];
      });
    };

    const onOrderUpdated = (ord) => {
      if (ord.tableNumber === tableNum) {
        setOrders((prev) => {
          const exists = prev.some((o) => o._id === ord._id);
          return exists ? prev.map((o) => (o._id === ord._id ? ord : o)) : [ord, ...prev];
        });
      }
    };

    socket.on('menu:updated', onMenuUpdated);
    socket.on('order:new', onOrderUpdated);
    socket.on('order:updated', onOrderUpdated);

    return () => {
      socket.off('menu:updated', onMenuUpdated);
      socket.off('order:new', onOrderUpdated);
      socket.off('order:updated', onOrderUpdated);
    };
  }, [tableNum]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(menu.map((m) => m.category)));
    return ['All', ...cats];
  }, [menu]);

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (vegOnly && !item.isVeg) return false;
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [menu, category, vegOnly, search]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = menu.find((m) => m._id === id);
        return item ? { ...item, quantity: qty, note: notes[id] || '' } : null;
      })
      .filter(Boolean);
  }, [cart, menu, notes]);

  const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const taxRate = settings?.taxRatePercent ?? 5;
  const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
  const totalAmount = Number((subtotal + taxAmount).toFixed(2));
  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  function updateQty(itemId, delta) {
    setCart((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta);
      return { ...prev, [itemId]: next };
    });
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setPlacing(true);
    setErrorMsg('');
    try {
      const paymentReference =
        paymentMethod === 'online' ? `UPI-${Date.now().toString().slice(-6)}` : '';

      const { data } = await api.post('/orders', {
        tableNumber: tableNum,
        guestName,
        guestPhone,
        paymentMethod,
        paymentReference,
        items: cartItems.map((i) => ({
          menuItemId: i._id,
          name: i.name,
          quantity: i.quantity,
          notes: i.note,
        })),
      });

      setOrders((prev) => [data, ...prev]);
      setCart({});
      setNotes({});
      setCartOpen(false);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  }

  async function handleCallWaiter(reason) {
    try {
      await api.post('/waiter-calls', { tableNumber: tableNum, reason });
      setWaiterOpen(false);
      setWaiterToast(`Alert sent to staff: "${reason}" for Table ${tableNum}`);
      setTimeout(() => setWaiterToast(''), 4000);
    } catch {
      setWaiterToast('Failed to alert staff. Please try again.');
    }
  }

  async function handlePayOrderOnline(orderId) {
    try {
      const { data } = await api.patch(`/orders/${orderId}/payment`, {
        paymentMethod: 'online',
        paymentStatus: 'paid',
        paymentReference: `UPI-${Date.now().toString().slice(-6)}`,
      });
      setOrders((prev) => prev.map((o) => (o._id === data._id ? data : o)));
    } catch {
      setErrorMsg('Payment update failed');
    }
  }

  async function submitFeedback(googleClicked = false) {
    try {
      await api.post('/feedback', {
        orderId: latestOrder?._id,
        orderNumber: latestOrder?.orderNumber,
        tableNumber: tableNum,
        guestName: guestName || 'Guest',
        rating,
        comment,
        googleReviewClicked: googleClicked,
      });
      setFeedbackSent(true);
    } catch {
      // ignore
    }
  }

  const latestOrder = orders[0];

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Top Restaurant Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <Utensils className="h-4 w-4 text-amber-600" />
              <h1 className="text-base font-bold text-slate-900">
                {settings?.restaurantName || 'Spice Garden Bistro'}
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              Table <span className="font-semibold text-amber-700">#{tableNum}</span> • Scan &amp; Order
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWaiterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              <BellRing className="h-3.5 w-3.5" /> Call Waiter
            </button>
            <Link to="/" className="text-xs text-slate-400 hover:text-slate-700">
              Hub
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4 space-y-6">
        {waiterToast && (
          <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-md">
            {waiterToast}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Live Order Tracker & Instant Confirmation Card */}
        {latestOrder && latestOrder.status !== 'cancelled' && (
          <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Order Confirmed • {latestOrder.orderNumber}
                </span>
                <h2 className="text-lg font-bold text-slate-900 capitalize">
                  Status: {latestOrder.status}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">
                <Clock className="h-4 w-4" />
                {latestOrder.status === 'ready'
                  ? 'Ready to Serve!'
                  : latestOrder.status === 'served'
                  ? 'Served — Enjoy!'
                  : `Ready in ~${latestOrder.estimatedMinutes} mins`}
              </div>
            </div>

            {/* Stepper */}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {STATUS_STEPS.map((st, idx) => {
                const currentIdx = STATUS_STEPS.indexOf(latestOrder.status);
                const done = idx <= currentIdx;
                return (
                  <div key={st} className="text-center">
                    <div
                      className={`h-2 rounded-full ${
                        done ? 'bg-amber-500' : 'bg-slate-200'
                      }`}
                    />
                    <span
                      className={`mt-1 block text-[11px] font-medium capitalize ${
                        done ? 'text-amber-800' : 'text-slate-400'
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-3 text-xs text-slate-600">
              <span>
                Total: <strong className="text-slate-900">₹{latestOrder.totalAmount.toFixed(2)}</strong> •{' '}
                Payment: <strong className="uppercase">{latestOrder.paymentMethod}</strong> (
                <span className={latestOrder.paymentStatus === 'paid' ? 'text-emerald-600 font-bold' : 'text-amber-700 font-semibold'}>
                  {latestOrder.paymentStatus}
                </span>
                )
              </span>
              {latestOrder.paymentStatus !== 'paid' && (
                <button
                  onClick={() => handlePayOrderOnline(latestOrder._id)}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Pay Online Now (UPI)
                </button>
              )}
            </div>
          </section>
        )}

        {/* Search & Filters */}
        <section className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search dishes, paneer, biryani..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                vegOnly
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Veg Only
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Menu List */}
        <section className="grid gap-3 sm:grid-cols-2">
          {filteredMenu.map((item) => {
            const qty = cart[item._id] || 0;
            const outOfStock = !item.isAvailable || (item.trackStock && item.stockQuantity <= 0);

            return (
              <div
                key={item._id}
                className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-24 w-24 shrink-0 rounded-xl object-cover bg-slate-100"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                    <Utensils className="h-6 w-6" />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${
                          item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}
                      />
                      {item.isBestseller && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          BESTSELLER
                        </span>
                      )}
                      <span className="ml-auto text-[11px] text-slate-400">
                        ~{item.prepTimeMinutes}m
                      </span>
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900 leading-snug">{item.name}</h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.description}</p>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-slate-900">₹{item.price}</span>

                    {outOfStock ? (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-400">
                        Sold Out
                      </span>
                    ) : qty === 0 ? (
                      <button
                        onClick={() => updateQty(item._id, 1)}
                        className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        + Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-slate-900 px-2 py-1 text-white">
                        <button onClick={() => updateQty(item._id, -1)}>
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-bold">{qty}</span>
                        <button onClick={() => updateQty(item._id, 1)}>
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Feature 8: Post-Meal 1-Tap Feedback & Google Review */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Enjoyed your meal?</h3>
              <p className="text-xs text-slate-500">Leave quick feedback or a 1-tap Google Review</p>
            </div>
            <a
              href={settings?.googleReviewUrl || 'https://g.page/r/your-google-place-id/review'}
              target="_blank"
              rel="noreferrer"
              onClick={() => submitFeedback(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              1-Tap Google Review <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {feedbackSent ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Thank you for your feedback!
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => submitFeedback(false)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Submit
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Sticky Bottom Cart Bar */}
      {totalCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 mx-auto max-w-3xl px-4">
          <button
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-900 px-5 py-3.5 text-white shadow-xl hover:bg-slate-800"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5 text-amber-400" />
              <span className="text-sm font-bold">{totalCount} item(s)</span>
            </div>
            <div className="text-sm font-bold text-amber-400">
              ₹{totalAmount.toFixed(2)} • Review &amp; Order →
            </div>
          </button>
        </div>
      )}

      {/* Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold">Your Order (Table #{tableNum})</h2>
              <button onClick={() => setCartOpen(false)} className="rounded-full p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="mt-4 space-y-4">
              <div className="space-y-2.5">
                {cartItems.map((item) => (
                  <div key={item._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="text-sm font-bold">₹{item.price * item.quantity}</span>
                    </div>
                    <input
                      type="text"
                      placeholder="Kitchen note (e.g. less spicy)..."
                      value={notes[item._id] || ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [item._id]: e.target.value }))}
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Your Name (optional)"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                />
                <input
                  type="tel"
                  placeholder="Phone (optional)"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                />
              </div>

              {/* Feature 5: Payment Options */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  Choose Payment Option
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'online', label: 'Pay Online', sub: 'UPI / Card', icon: CreditCard },
                    { id: 'table', label: 'At Table', sub: 'Waiter Collects', icon: Wallet },
                    { id: 'counter', label: 'At Counter', sub: 'Cash / POS', icon: Utensils },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className={`h-4 w-4 mb-1 ${active ? 'text-amber-700' : 'text-slate-500'}`} />
                        <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                        <div className="text-[10px] text-slate-500">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-sm space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST ({taxRate}%)</span>
                  <span>₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Payable</span>
                  <span>₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={placing}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-950 shadow-md hover:bg-amber-400 disabled:opacity-50"
              >
                {placing
                  ? 'Sending to Kitchen...'
                  : paymentMethod === 'online'
                  ? `Pay ₹${totalAmount.toFixed(2)} & Place Order`
                  : `Place Order (Pay ${paymentMethod === 'table' ? 'at Table' : 'at Counter'})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Call Waiter Modal */}
      {waiterOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900">Need Staff at Table #{tableNum}?</h3>
              <button onClick={() => setWaiterOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {['Call Waiter', 'Water & Cutlery', 'Request Bill', 'Table Assistance'].map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleCallWaiter(reason)}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800 hover:border-amber-500 hover:bg-amber-50"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
