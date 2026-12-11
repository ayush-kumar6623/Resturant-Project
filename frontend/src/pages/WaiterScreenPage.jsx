import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Check, CreditCard, LogIn, Utensils } from 'lucide-react';
import api from '../api/client';
import { getSocket, playAlertBeep } from '../api/socket';
import { useAuth } from '../context/AuthContext';

export default function WaiterScreenPage() {
  const { user, login } = useAuth();
  const [calls, setCalls] = useState([]);
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);

  async function loadAll() {
    const [cRes, tRes, oRes] = await Promise.all([
      api.get('/waiter-calls?activeOnly=true'),
      api.get('/tables'),
      api.get('/orders?activeOnly=true'),
    ]);
    setCalls(cRes.data);
    setTables(tRes.data);
    setOrders(oRes.data);
  }

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    socket.emit('join:staff');

    const onCall = (call) => {
      setCalls((prev) => [call, ...prev]);
      playAlertBeep(740);
    };
    const onCallUpdated = (call) => {
      setCalls((prev) =>
        call.status === 'resolved'
          ? prev.filter((c) => c._id !== call._id)
          : prev.map((c) => (c._id === call._id ? call : c))
      );
    };
    const onTableUpdated = (tbl) => {
      setTables((prev) => prev.map((t) => (t._id === tbl._id ? tbl : t)));
    };
    const onOrderChange = () => {
      api.get('/orders?activeOnly=true').then((r) => setOrders(r.data));
    };

    socket.on('waiter:call', onCall);
    socket.on('waiter:updated', onCallUpdated);
    socket.on('table:updated', onTableUpdated);
    socket.on('order:new', onOrderChange);
    socket.on('order:updated', onOrderChange);

    return () => {
      socket.off('waiter:call', onCall);
      socket.off('waiter:updated', onCallUpdated);
      socket.off('table:updated', onTableUpdated);
      socket.off('order:new', onOrderChange);
      socket.off('order:updated', onOrderChange);
    };
  }, []);

  async function ensureAuth() {
    if (!user) {
      await login('waiter@restaurant.com', 'password123');
    }
  }

  async function handleCallAction(id, status) {
    await ensureAuth();
    const { data } = await api.patch(`/waiter-calls/${id}`, { status });
    if (status === 'resolved') {
      setCalls((prev) => prev.filter((c) => c._id !== id));
    } else {
      setCalls((prev) => prev.map((c) => (c._id === id ? data : c)));
    }
  }

  async function markOrderPaid(orderId) {
    await api.patch(`/orders/${orderId}/payment`, { paymentStatus: 'paid' });
    loadAll();
  }

  async function markOrderServed(orderId) {
    await ensureAuth();
    await api.patch(`/orders/${orderId}/status`, { status: 'served' });
    loadAll();
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-5 w-5 text-rose-600" />
            <div>
              <h1 className="text-lg font-bold text-slate-900">Waiter &amp; Table Service Screen</h1>
              <p className="text-xs text-slate-500">Instant guest call alerts &amp; table-side payment collection</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!user && (
              <button
                onClick={() => login('waiter@restaurant.com', 'password123')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <LogIn className="h-3.5 w-3.5" /> Waiter Demo Sign-In
              </button>
            )}
            <Link to="/" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium">
              Hub
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 grid gap-6 lg:grid-cols-3">
        {/* Urgent Waiter Calls */}
        <section className="lg:col-span-1 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Active Waiter Calls ({calls.length})
          </h2>
          {calls.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
              No pending table alerts.
            </div>
          ) : (
            calls.map((c) => (
              <div
                key={c._id}
                className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                    Table #{c.tableNumber}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="mt-2 font-semibold text-slate-900">{c.reason}</div>
                <div className="mt-3 flex gap-2">
                  {c.status === 'pending' && (
                    <button
                      onClick={() => handleCallAction(c._id, 'acknowledged')}
                      className="flex-1 rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-slate-950"
                    >
                      On My Way
                    </button>
                  )}
                  <button
                    onClick={() => handleCallAction(c._id, 'resolved')}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Done
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Tables & Ready Orders */}
        <section className="lg:col-span-2 space-y-5">
          <div>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-600">
              Live Floor Status
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {tables.map((t) => (
                <div
                  key={t._id}
                  className={`rounded-2xl border p-3.5 ${
                    t.status === 'bill_requested'
                      ? 'border-amber-400 bg-amber-50'
                      : t.status === 'occupied'
                      ? 'border-blue-300 bg-blue-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{t.label}</span>
                    <Utensils className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="mt-1 text-xs font-semibold capitalize text-slate-600">
                    {t.status.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-600">
              Active Orders &amp; Table Payments
            </h2>
            <div className="space-y-2.5">
              {orders.map((ord) => (
                <div
                  key={ord._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">Table #{ord.tableNumber}</span>
                      <span className="text-xs text-slate-400">{ord.orderNumber}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                        {ord.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      ₹{ord.totalAmount.toFixed(2)} • Pay: <strong className="uppercase">{ord.paymentMethod}</strong> (
                      {ord.paymentStatus})
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {ord.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => markOrderPaid(ord._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Collect Payment
                      </button>
                    )}
                    {ord.status === 'ready' && (
                      <button
                        onClick={() => markOrderServed(ord._id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Mark Served
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
