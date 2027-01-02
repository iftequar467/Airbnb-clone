import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, ShieldCheck, CalendarCheck, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setEmail(role === 'host' ? 'host@staynest.demo' : 'guest@staynest.demo');
    setPassword('Demo@1234');
    setError('');
  };

  return (
    <main id="main-content" className="animate-page-enter mx-auto flex min-h-[78dvh] max-w-5xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-[32px] border border-neutral-200/80 bg-white shadow-[0_24px_60px_rgba(18,18,21,0.08)] md:grid-cols-[0.95fr_1.05fr]">
        {/* Editorial dark visual panel */}
        <div className="auth-visual-panel relative hidden flex-col justify-between overflow-hidden p-9 text-white md:flex">
          <div
            aria-hidden="true"
            className="hero-orb-a pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-[#ff385c]/25 blur-3xl"
          />
          <div className="relative">
            <BrandLogo size="md" tone="dark" />
          </div>

          <div className="relative space-y-5">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight">
              Your gateway to{' '}
              <span className="font-display italic font-semibold text-[#ffe6b8]">
                remarkable
              </span>{' '}
              places to stay.
            </h2>
            <ul className="space-y-3 text-sm text-neutral-300">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ffe6b8]">
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                Real-time calendars with conflict-free booking
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ffe6b8]">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                Interactive maps and verified guest reviews
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ffe6b8]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                Transparent pricing in Indian Rupees (₹)
              </li>
            </ul>
          </div>

          <p className="relative text-xs text-neutral-400">
            Sign in as a guest to reserve stays, or as a host to manage properties.
          </p>
        </div>

        {/* Form surface */}
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="mb-6 text-center md:text-left">
            <div className="mx-auto mb-3 flex justify-center md:hidden">
              <BrandLogo size="lg" showText={false} />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-neutral-600">Sign in to book stays or manage listings.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm transition focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm transition focus:border-neutral-900 focus:outline-none"
              />
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-brand-gradient w-full rounded-full px-4 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-55"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-[#ece5da] bg-[#f7f4ef] p-3.5">
            <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              Quick fill seeded demo accounts
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('guest')}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-900"
              >
                Demo Guest
              </button>
              <button
                type="button"
                onClick={() => fillDemo('host')}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-900"
              >
                Demo Host
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-neutral-600 md:text-left">
            New to StayNest?{' '}
            <Link to="/register" className="font-bold text-brand hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
