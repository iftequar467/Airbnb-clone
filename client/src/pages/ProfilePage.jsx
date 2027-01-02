import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { User, Heart, Briefcase, LayoutDashboard, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function ProfilePage() {
  useDocumentTitle('Account Profile');
  const { user, isHost, wishlistIds, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    bio: '',
    avatar: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      bio: user.bio || '',
      avatar: user.avatar || '',
    });
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSavedNotice(false);
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar.trim(),
      });
      setSavedNotice(true);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  const memberSince = user?.createdAt
    ? format(new Date(user.createdAt), 'MMMM yyyy')
    : 'Recent member';

  return (
    <main id="main-content" className="animate-page-enter mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">Account Profile</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Manage your public profile details shown on bookings, reviews, and listings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[0.95fr_1.4fr] md:items-start">
        <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col items-center text-center">
            {form.avatar ? (
              <img
                src={form.avatar}
                alt={form.name || user?.name}
                className="h-24 w-24 rounded-full object-cover ring-4 ring-neutral-100"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-neutral-900 text-3xl font-extrabold text-white ring-4 ring-neutral-100">
                {(form.name || user?.name || 'U').charAt(0).toUpperCase()}
              </div>
            )}

            <h2 className="mt-4 text-xl font-bold text-neutral-900">{user?.name}</h2>
            <p className="text-sm text-neutral-500">{user?.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {user?.role} account
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-neutral-100 pt-4 text-center">
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="text-xl font-extrabold text-neutral-900">{wishlistIds.size}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Saved stays
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="text-xs font-bold text-neutral-900">{memberSince}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Member since
              </p>
            </div>
          </div>

          <nav aria-label="Account shortcuts" className="space-y-1.5 border-t border-neutral-100 pt-4">
            <Link
              to="/trips"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Briefcase className="h-4 w-4 text-neutral-500" aria-hidden="true" />
              My Trips
            </Link>
            <Link
              to="/wishlists"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Heart className="h-4 w-4 text-neutral-500" aria-hidden="true" />
              Wishlists
            </Link>
            {isHost && (
              <Link
                to="/host"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-neutral-900"
              >
                <LayoutDashboard className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                Host Dashboard
              </Link>
            )}
          </nav>
        </section>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-neutral-200 bg-white p-6 shadow-xs sm:p-7"
        >
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-neutral-700" aria-hidden="true" />
            <h2 className="text-lg font-bold text-neutral-900">Edit profile</h2>
          </div>

          <div>
            <label htmlFor="profile-name" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Full name
            </label>
            <input
              id="profile-name"
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={(e) => {
                setSavedNotice(false);
                setForm((prev) => ({ ...prev, name: e.target.value }));
              }}
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Email (read-only)
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full cursor-not-allowed rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-500"
            />
          </div>

          <div>
            <label htmlFor="profile-avatar" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Avatar URL (optional https://)
            </label>
            <input
              id="profile-avatar"
              type="url"
              value={form.avatar}
              onChange={(e) => {
                setSavedNotice(false);
                setForm((prev) => ({ ...prev, avatar: e.target.value }));
              }}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="profile-bio" className="text-xs font-bold uppercase tracking-wide text-neutral-600">
                About you
              </label>
              <span className="text-[11px] text-neutral-400">{form.bio.length} / 400</span>
            </div>
            <textarea
              id="profile-bio"
              rows={4}
              maxLength={400}
              value={form.bio}
              onChange={(e) => {
                setSavedNotice(false);
                setForm((prev) => ({ ...prev, bio: e.target.value }));
              }}
              placeholder="Share your travel style or hosting philosophy..."
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Your profile changes have been saved.</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-brand-gradient rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
