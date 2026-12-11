import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Clock, CheckCircle, Flame, Volume2, LogIn } from 'lucide-react';
import api from '../api/client';
import { getSocket, playAlertBeep } from '../api/socket';
import { useAuth } from '../context/AuthContext';

export default function KitchenDisplayPage() {
  const { user, login } = useAuth();
  const [orders, setOrders] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [filter, setFilter] = useState('active'); // active | served

  async function loadOrders() {
    try {
      const { data } = await api.get('/orders');
      setOrders(data);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadOrders();
    const socket = getSocket();
    socket.emit('join:kitchen');

    const onNewOrder = (order) => {
      setOrders((prev) => [order, ...prev.filter((o) => o._id !== order._id)]);
      if (soundEnabled) playAlertBeep(920);
    };

    const onUpdatedOrder = (order) => {
      setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)));
    };

    socket.on('order:new', onNewOrder);
    socket.on('order:updated', onUpdatedOrder);
    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:updated', onUpdatedOrder);
    };
  }, [soundEnabled]);

  async function updateStatus(orderId, status) {
    if (!user) {
      await login('kitchen@restaurant.com', 'password123');
    }
    const { data } = await api.patch(`/orders/${orderId}/status`, { status });
    setOrders((prev) => prev.map((o) => (o._id === data._id ? data : o)));
  }

  const visibleOrders = orders.filter((o) =>
    filter === 'active'
      ? ['placed', 'confirmed', 'preparing', 'ready'].includes(o.status)
      : o.status === 'served'
  );

  const statusBadge = {
    confirmed: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    preparing: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    ready: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    served: 'bg-slate-700 text-slate-300 border-slate-600',
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-900/90 px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ChefHat className="h-6 w-6 text-amber-400" />
            <div>
              <h1 className="text-lg font-bold">Kitchen Display System (KDS)</h1>
              <p className="text-xs text-slate-400">Live orders with Table Numbers &amp; Prep Timers</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-slate-800 p-0.5 text-xs">
              <button
                onClick={() => setFilter('active')}
                className={`rounded-md px-3 py-1.5 font-medium ${
                  filter === 'active' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Active ({orders.filter((o) => !['served', 'cancelled'].includes(o.status)).length})
              </button>
              <button
                onClick={() => setFilter('served')}
                className={`rounded-md px-3 py-1.5 font-medium ${
                  filter === 'served' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Served
              </button>
            </div>

            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs ${
                soundEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/10 text-slate-400'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" /> {soundEnabled ? 'Chime On' : 'Muted'}
            </button>

            {!user && (
              <button
                onClick={() => login('kitchen@restaurant.com', 'password123')}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
              >
                <LogIn className="h-3.5 w-3.5" /> Kitchen Demo Sign-In
              </button>
            )}

            <Link to="/" className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5">
              Hub
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4">
        {visibleOrders.length === 0 ? (
          <div className="mt-16 text-center text-slate-500">
            <ChefHat className="mx-auto mb-3 h-12 w-12 opacity-40" />
            <p className="text-base font-medium">No {filter} kitchen tickets right now.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleOrders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900 p-4 shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="inline-block rounded-lg bg-amber-500 px-2.5 py-1 text-sm font-extrabold text-slate-950">
                        TABLE #{ord.tableNumber}
                      </span>
                      <div className="mt-1 text-xs text-slate-400">
                        {ord.orderNumber} • {ord.guestName}
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        statusBadge[ord.status] || statusBadge.confirmed
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span>Target: ~{ord.estimatedMinutes} mins</span>
                    <span className="ml-auto">
                      {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-2 border-t border-white/5 pt-3">
                    {ord.items.map((item, idx) => (
                      <li key={idx} className="text-sm">
                        <div className="flex justify-between font-semibold">
                          <span>
                            <span className="mr-1.5 text-amber-400">{item.quantity}×</span>
                            {item.name}
                          </span>
                        </div>
                        {item.notes && (
                          <p className="ml-5 text-xs italic text-rose-300">Note: {item.notes}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                  {ord.status === 'confirmed' && (
                    <button
                      onClick={() => updateStatus(ord._id, 'preparing')}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400"
                    >
                      <Flame className="h-4 w-4" /> Start Preparing
                    </button>
                  )}
                  {ord.status === 'preparing' && (
                    <button
                      onClick={() => updateStatus(ord._id, 'ready')}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <CheckCircle className="h-4 w-4" /> Mark Ready
                    </button>
                  )}
                  {ord.status === 'ready' && (
                    <button
                      onClick={() => updateStatus(ord._id, 'served')}
                      className="col-span-2 rounded-xl bg-slate-700 py-2 text-xs font-bold text-white hover:bg-slate-600"
                    >
                      Mark Served
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
