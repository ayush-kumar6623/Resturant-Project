import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('owner@restaurant.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'kitchen') navigate('/kitchen');
      else if (user.role === 'waiter') navigate('/waiter');
      else navigate('/owner');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  }

  function fillDemo(roleEmail) {
    setEmail(roleEmail);
    setPassword('password123');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Staff &amp; Owner Login</h1>
            <p className="text-xs text-slate-400">Access Owner POS, Kitchen Display or Waiter Screen</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" /> {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="text-xs text-slate-400 mb-2">1-Click Demo Credentials (password: password123):</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('owner@restaurant.com')}
              className="rounded-lg border border-white/10 bg-slate-800 px-2 py-1.5 text-xs hover:border-amber-400"
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() => fillDemo('kitchen@restaurant.com')}
              className="rounded-lg border border-white/10 bg-slate-800 px-2 py-1.5 text-xs hover:border-amber-400"
            >
              Kitchen
            </button>
            <button
              type="button"
              onClick={() => fillDemo('waiter@restaurant.com')}
              className="rounded-lg border border-white/10 bg-slate-800 px-2 py-1.5 text-xs hover:border-amber-400"
            >
              Waiter
            </button>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs text-amber-400 hover:underline">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
