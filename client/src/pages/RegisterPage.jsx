import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'guest',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      showToast(`Account created! Welcome, ${user.name}.`, 'success');
      navigate(user.role === 'host' ? '/host' : '/', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="mx-auto flex min-h-[78dvh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-neutral-200 bg-white p-7 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white">
            <Home className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-neutral-900">Create your account</h1>
          <p className="mt-1 text-sm text-neutral-600">Join StayNest as a traveler or property host.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-neutral-600">
              Account type
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { value: 'guest', title: 'Guest', desc: 'Book stays & review' },
                { value: 'host', title: 'Host', desc: 'List & manage homes' },
              ].map((option) => {
                const active = form.role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForm((prev) => ({ ...prev, role: option.value }))}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-500'
                    }`}
                  >
                    <span className="block text-sm font-bold">{option.title}</span>
                    <span className={`block text-[11px] ${active ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {option.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="register-name" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Full name
            </label>
            <input
              id="register-name"
              required
              minLength={2}
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Jane Doe"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Password
            </label>
            <span id="register-pwd-hint" className="mb-1 block text-[11px] text-neutral-500">
              Minimum 6 characters.
            </span>
            <input
              id="register-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              aria-describedby="register-pwd-hint"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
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
            className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-55"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
