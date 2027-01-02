import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Briefcase, Star, Calendar, Users, XCircle, Receipt } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { getApiErrorMessage } from '../services/api';
import { formatINR } from '../utils/currency';
import { runViewTransition } from '../utils/viewTransition';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import OptimizedImage from '../components/OptimizedImage';
import ReviewForm from '../components/ReviewForm';
import BookingReceiptDialog from '../components/BookingReceiptDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

const STATUS_STYLES = {
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-blue-50 text-blue-800 border-blue-200',
  cancelled: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

function formatShortDate(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return format(new Date(y, m - 1, d), 'MMM d, yyyy');
}

export default function TripsPage() {
  useDocumentTitle('My Trips');
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState([]);
  const [filterTab, setFilterTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewBooking, setReviewBooking] = useState(null);
  const [receiptBooking, setReceiptBooking] = useState(null);
  const [cancelBooking, setCancelBooking] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load your trips.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const counts = useMemo(() => {
    return bookings.reduce(
      (acc, b) => {
        acc.all += 1;
        if (b.status === 'confirmed' || b.status === 'pending') acc.upcoming += 1;
        if (b.status === 'completed') acc.completed += 1;
        if (b.status === 'cancelled') acc.cancelled += 1;
        return acc;
      },
      { all: 0, upcoming: 0, completed: 0, cancelled: 0 }
    );
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (filterTab === 'upcoming') {
      return bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending');
    }
    if (filterTab === 'completed') {
      return bookings.filter((b) => b.status === 'completed');
    }
    if (filterTab === 'cancelled') {
      return bookings.filter((b) => b.status === 'cancelled');
    }
    return bookings;
  }, [bookings, filterTab]);

  const handleConfirmCancel = async () => {
    if (!cancelBooking) return;
    setUpdatingId(cancelBooking._id);
    try {
      await bookingService.updateStatus(cancelBooking._id, 'cancelled');
      showToast('Reservation cancelled. Dates are now released.', 'info');
      setCancelBooking(null);
      await loadBookings();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel reservation.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main id="main-content" className="animate-page-enter mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">My Trips</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Track upcoming stays, view itemized receipts, cancel reservations, and review completed trips.
        </p>
      </div>

      {!loading && !error && bookings.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter trips by status"
          className="sliding-tabs flex gap-2 overflow-x-auto border-b border-neutral-200 no-scrollbar"
        >
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
            { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filterTab === item.id}
              onClick={() => runViewTransition(() => setFilterTab(item.id))}
              className={`shrink-0 px-4 py-3 text-sm font-semibold transition ${
                filterTab === item.id ? 'text-neutral-900' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {error ? (
        <ErrorState title="Could not load trips" message={error} onRetry={loadBookings} />
      ) : loading ? (
        <div className="space-y-4" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-36 rounded-2xl skeleton" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No trips booked yet"
          description="Once you reserve a stay, your itinerary, receipts, and review options will appear here."
          actionLabel="Explore stays"
          onAction={() => navigate('/')}
        />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={`No ${filterTab} trips`}
          description="Try switching tabs to view your other reservations."
          actionLabel="Show all trips"
          onAction={() => setFilterTab('all')}
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking, idx) => {
            const listing = booking.listing;
            const statusClass = STATUS_STYLES[booking.status] || STATUS_STYLES.pending;
            const canCancel = booking.status === 'pending' || booking.status === 'confirmed';

            return (
              <article
                key={booking._id}
                data-reveal="up"
                style={{ '--reveal-delay': `${Math.min(idx, 6) * 55}ms` }}
                className="glow-border-hover flex flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-xs sm:flex-row"
              >
                <Link
                  to={listing ? `/listings/${listing._id}` : '/'}
                  className="block shrink-0 sm:w-56"
                >
                  <OptimizedImage
                    src={listing?.images?.[0]}
                    alt={listing?.title || 'Booked stay'}
                    aspectClass="aspect-[16/10] sm:aspect-auto sm:h-full"
                    sizes="(max-width: 640px) 100vw, 224px"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to={listing ? `/listings/${listing._id}` : '/'}
                          className="text-base font-bold text-neutral-900 hover:underline"
                        >
                          {listing?.title || 'Listing removed'}
                        </Link>
                        {listing && (
                          <p className="text-xs text-neutral-500">
                            {listing.city}, {listing.country} · Hosted by {booking.host?.name || 'Host'}
                          </p>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusClass}`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                        {formatShortDate(booking.checkIn)} – {formatShortDate(booking.checkOut)} ({booking.nights}{' '}
                        {booking.nights === 1 ? 'night' : 'nights'})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                        {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
                      </span>
                    </div>

                    {booking.review && (
                      <p className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        You rated this stay {booking.review.rating}/5
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
                    <p className="text-sm font-bold text-neutral-900">
                      Total: {formatINR(booking.totalPrice, { decimals: true })}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReceiptBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-900 hover:bg-neutral-50"
                      >
                        <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                        Receipt
                      </button>
                      {booking.canReview && (
                        <button
                          type="button"
                          onClick={() => setReviewBooking(booking)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          Leave a review
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancelBooking(booking)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel trip
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ReviewForm
        open={Boolean(reviewBooking)}
        booking={reviewBooking}
        onClose={() => setReviewBooking(null)}
        onSubmitted={() => {
          showToast('Thank you! Your review has been published.', 'success');
          loadBookings();
        }}
      />

      <BookingReceiptDialog
        open={Boolean(receiptBooking)}
        booking={receiptBooking}
        onClose={() => setReceiptBooking(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelBooking)}
        title="Cancel this reservation?"
        description="Cancelling will immediately release these dates for other travelers. This action cannot be undone."
        confirmLabel="Yes, cancel trip"
        cancelLabel="Keep reservation"
        destructive
        loading={Boolean(updatingId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelBooking(null)}
      />
    </main>
  );
}
