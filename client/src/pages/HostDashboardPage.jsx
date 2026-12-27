import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Plus,
  Pencil,
  Trash2,
  Building2,
  CalendarCheck,
  IndianRupee,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { listingService } from '../services/listingService';
import { bookingService } from '../services/bookingService';
import { getApiErrorMessage } from '../services/api';
import { formatINR } from '../utils/currency';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import OptimizedImage from '../components/OptimizedImage';
import StarRating from '../components/StarRating';
import HostListingForm from '../components/HostListingForm';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

const STATUS_BADGES = {
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-blue-50 text-blue-800 border-blue-200',
  cancelled: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

function shortDate(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return format(new Date(y, m - 1, d), 'MMM d, yyyy');
}

export default function HostDashboardPage() {
  useDocumentTitle('Host Dashboard');
  const { showToast } = useToast();

  const [tab, setTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({
    totalBookings: 0,
    activeBookings: 0,
    completedBookings: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [myListings, hostBookingsRes] = await Promise.all([
        listingService.getMyListings(),
        bookingService.getHostBookings(),
      ]);
      setListings(myListings || []);
      setBookings(hostBookingsRes.data || []);
      setSummary(
        hostBookingsRes.meta?.summary || {
          totalBookings: 0,
          activeBookings: 0,
          completedBookings: 0,
          totalRevenue: 0,
        }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load host dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveListing = async (payload) => {
    setSaving(true);
    try {
      if (editingListing) {
        await listingService.updateListing(editingListing._id, payload);
        showToast('Listing updated successfully.', 'success');
      } else {
        await listingService.createListing(payload);
        showToast('New listing published!', 'success');
      }
      setFormOpen(false);
      setEditingListing(null);
      await loadDashboard();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to save listing.');
      showToast(msg, 'error');
      throw new Error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await listingService.deleteListing(deletingTarget._id);
      showToast('Listing deleted.', 'info');
      setDeletingTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete listing.'), 'error');
      setDeletingTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleBookingTransition = async (bookingId, status) => {
    setUpdatingBookingId(bookingId);
    try {
      await bookingService.updateStatus(bookingId, status);
      showToast(`Booking marked as ${status}.`, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update booking status.'), 'error');
    } finally {
      setUpdatingBookingId(null);
    }
  };

  return (
    <main id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">Host Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage your properties, track revenue, and coordinate guest stays.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingListing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add new listing
        </button>
      </div>

      {/* KPI Metrics */}
      <section aria-label="Hosting overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Properties</span>
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-neutral-900">{listings.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Active Bookings</span>
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-neutral-900">{summary.activeBookings}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Completed Stays</span>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-neutral-900">{summary.completedBookings}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Gross Revenue</span>
            <IndianRupee className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-neutral-900">
            {formatINR(summary.totalRevenue)}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-200" role="tablist" aria-label="Dashboard sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'listings'}
          onClick={() => setTab('listings')}
          className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === 'listings'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-800'
          }`}
        >
          My Listings ({listings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          onClick={() => setTab('bookings')}
          className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === 'bookings'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-800'
          }`}
        >
          Reservations ({bookings.length})
        </button>
      </div>

      {error ? (
        <ErrorState title="Could not load dashboard" message={error} onRetry={loadDashboard} />
      ) : loading ? (
        <div className="space-y-4" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-28 rounded-2xl skeleton" />
          ))}
        </div>
      ) : tab === 'listings' ? (
        listings.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="You haven't published any stays yet"
            description="Create your first listing to start accepting conflict-free bookings and guest reviews."
            actionLabel="Create first listing"
            onAction={() => {
              setEditingListing(null);
              setFormOpen(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {listings.map((listing) => (
              <article
                key={listing._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs sm:flex-row"
              >
                <div className="shrink-0 sm:w-44">
                  <OptimizedImage
                    src={listing.images?.[0]}
                    alt={listing.title}
                    aspectClass="aspect-[16/10] sm:aspect-auto sm:h-full"
                    sizes="(max-width: 640px) 100vw, 176px"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="line-clamp-2 text-sm font-bold text-neutral-900">
                        {listing.title}
                      </h2>
                      <StarRating rating={listing.averageRating} count={listing.reviewCount} />
                    </div>
                    <p className="text-xs text-neutral-500">
                      {listing.city}, {listing.country} · {formatINR(listing.pricePerNight)}/night
                    </p>
                    <p className="text-xs text-neutral-600">
                      {listing.metrics?.totalBookings || 0} bookings ·{' '}
                      <strong className="text-neutral-900">
                        {formatINR(listing.metrics?.revenue || 0)}
                      </strong>{' '}
                      earned
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Link
                      to={`/listings/${listing._id}`}
                      className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingListing(listing);
                        setFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTarget(listing)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No guest reservations yet"
          description="Incoming bookings across your properties will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="visually-hidden">Reservations across your hosted listings</caption>
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-bold uppercase tracking-wider text-neutral-600">
              <tr>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {bookings.map((booking) => {
                const canComplete = booking.status === 'confirmed';
                const canCancel = booking.status === 'confirmed' || booking.status === 'pending';
                const badgeClass = STATUS_BADGES[booking.status] || STATUS_BADGES.pending;

                return (
                  <tr key={booking._id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-neutral-900">{booking.guest?.name}</p>
                      <p className="text-xs text-neutral-500">{booking.guest?.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-neutral-900">{booking.listing?.title}</p>
                      <p className="text-xs text-neutral-500">
                        {booking.guests} guest{booking.guests === 1 ? '' : 's'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-neutral-700">
                      {shortDate(booking.checkIn)} – {shortDate(booking.checkOut)}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-neutral-900">
                      {formatINR(booking.totalPrice, { decimals: true })}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
                        {canComplete && (
                          <button
                            type="button"
                            disabled={updatingBookingId === booking._id}
                            onClick={() => handleBookingTransition(booking._id, 'completed')}
                            className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Complete
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={updatingBookingId === booking._id}
                            onClick={() => handleBookingTransition(booking._id, 'cancelled')}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <HostListingForm
        open={formOpen}
        initialListing={editingListing}
        onClose={() => {
          setFormOpen(false);
          setEditingListing(null);
        }}
        onSave={handleSaveListing}
        saving={saving}
      />

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        title="Delete this listing?"
        description={`"${deletingTarget?.title || ''}" will be permanently removed. Listings with active bookings cannot be deleted until those bookings are cancelled or completed.`}
        confirmLabel="Delete listing"
        cancelLabel="Keep listing"
        destructive
        loading={deleting}
        onConfirm={handleDeleteListing}
        onCancel={() => setDeletingTarget(null)}
      />
    </main>
  );
}
