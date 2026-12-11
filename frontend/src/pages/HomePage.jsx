import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ChefHat,
  BellRing,
  LayoutDashboard,
  CreditCard,
  MessageSquareHeart,
  Smartphone,
  ArrowRight,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../api/client';

export default function HomePage() {
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    api.get('/tables').then((r) => setTables(r.data)).catch(() => {});
    api.get('/dashboard/settings').then((r) => setSettings(r.data)).catch(() => {});
  }, []);

  const features = [
    { icon: QrCode, title: '1. Table QR Menu', desc: 'Unique QR per table — scan & order straight from guest phone.' },
    { icon: ChefHat, title: '2. Live Kitchen Screen', desc: 'Orders land on KDS instantly with table number & timers.' },
    { icon: Smartphone, title: '3. Instant Ready Time', desc: 'Guests see immediate order confirmation & prep countdown.' },
    { icon: BellRing, title: '4. 1-Tap Waiter Call', desc: 'Instant staff alert for water, cutlery, bill or help.' },
    { icon: CreditCard, title: '5. Flexible Payments', desc: 'Pay online (UPI/Card), at the table, or at the counter.' },
    { icon: LayoutDashboard, title: '6. Owner POS & Stock', desc: 'Orders, menu, inventory stock, QR codes & GST billing in 1 place.' },
    { icon: MessageSquareHeart, title: '7 & 8. WhatsApp & Reviews', desc: 'New order WhatsApp alerts, EOD sales summary & 1-tap Google Review.' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 text-white">
      <header className="border-b border-white/10 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                {settings?.restaurantName || 'TablePulse QR & POS'}
              </h1>
              <p className="text-xs text-slate-400">Complete MERN Restaurant QR Ordering &amp; POS Suite</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium hover:bg-white/10"
            >
              Staff Login
            </Link>
            <Link
              to="/owner"
              className="rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              Owner Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-12">
        <section className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              MERN Stack • Vercel Frontend + Render Backend
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              Smart QR Ordering, Kitchen Display &amp; Integrated POS
            </h2>
            <p className="text-slate-300 text-base sm:text-lg">
              Launch a complete restaurant digital experience: guests scan table QR codes, track live kitchen prep time, summon waiters in one tap, pay anywhere, and leave Google reviews seamlessly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/menu/1"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
              >
                Try Guest QR Menu (Table 1) <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/kitchen"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/15"
              >
                <ChefHat className="h-4 w-4 text-amber-400" /> Kitchen Screen (KDS)
              </Link>
              <Link
                to="/waiter"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/15"
              >
                <BellRing className="h-4 w-4 text-emerald-400" /> Waiter Alerts
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-amber-300">Quick Table QR Links</h3>
              <span className="text-xs text-slate-400">Tap any table to simulate QR scan</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(tables.length ? tables : [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ tableNumber: n, label: `Table ${n}`, status: 'available' }))).map((t) => (
                <Link
                  key={t.tableNumber}
                  to={`/menu/${t.tableNumber}`}
                  className="group rounded-xl border border-white/10 bg-slate-900/70 p-3 text-center transition hover:border-amber-400/60 hover:bg-slate-800"
                >
                  <QrCode className="mx-auto mb-1.5 h-6 w-6 text-amber-400 group-hover:scale-110 transition" />
                  <div className="text-sm font-semibold">{t.label}</div>
                  <div className="mt-1 text-[11px] capitalize text-slate-400">
                    {t.status.replace('_', ' ')}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 hover:border-amber-500/30 transition"
              >
                <Icon className="h-6 w-6 text-amber-400 mb-3" />
                <h3 className="font-semibold text-white">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{f.desc}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
