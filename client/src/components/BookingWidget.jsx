import { useState, useMemo, useEffect, useCallback } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, differenceInCalendarDays, addDays, startOfToday } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, AlertCircle } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { listingService } from '../services/listingService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StarRating from './StarRating';
import { formatINR } from '../utils/currency';

const SERVICE_FEE_RATE = 0.12;

function toLocalDate(isoDate) {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatIso(date) {
  return format(date, 'yyyy-MM-dd');
}

function rangeOverlapsBooked(range, bookedIntervals) {
  if (!range?.from || !range?.to) return false;
  return bookedIntervals.some(
    (interval) => interval.from < range.to && interval.to > range.from
  );
}

export default function BookingWidget({ listing, initialBookedRanges = null }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bookedRanges, setBookedRanges] = useState(initialBookedRanges || []);
  const [availabilityLoading, setAvailabilityLoading] = useState(initialBookedRanges === null);
  const [range, setRange] = useState({ from: undefined, to: undefined });
  const [guests, setGuests] = useState(1);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAvailability = useCallback(
    async (force = false) => {
      setAvailabilityLoading(true);
      try {
        const result = await listingService.getAvailability(listing._id, { force });
        setBookedRanges(result.bookedRanges || []);
      } catch {
        setBookedRanges([]);
      } finally {
        setAvailabilityLoading(false);
      }
    },
    [listing._id]
  );

  useEffect(() => {
    if (initialBookedRanges !== null) {
      setBookedRanges(initialBookedRanges);
      setAvailabilityLoading(false);
      return;
    }
    loadAvailability();
  }, [initialBookedRanges, loadAvailability]);

  const bookedIntervals = useMemo(
    () =>
      bookedRanges.map((entry) => ({
        from: toLocalDate(entry.checkIn),
        to: toLocalDate(entry.checkOut),
      })),
    [bookedRanges]
  );

  // Occupied nights are [checkIn, checkOut - 1 day] so checkout-day check-in remains selectable
  const disabledMatchers = useMemo(() => {
    const today = startOfToday();
    const matchers = [{ before: today }];
    for (const interval of bookedIntervals) {
      const lastOccupiedNight = addDays(interval.to, -1);
      if (lastOccupiedNight >= interval.from) {
        matchers.push({ from: interval.from, to: lastOccupiedNight });
      }
    }
    return matchers;
  }, [bookedIntervals]);

  const nights =
    range?.from && range?.to ? Math.max(0, differenceInCalendarDays(range.to, range.from)) : 0;
  const hasOverlap = rangeOverlapsBooked(range, bookedIntervals);
  const nightlyTotal = nights * listing.pricePerNight;
  const cleaningFee = listing.cleaningFee || 0;
  const serviceFee = Math.round(nightlyTotal * SERVICE_FEE_RATE * 100) / 100;
  const totalPrice = Math.round((nightlyTotal + cleaningFee + serviceFee) * 100) / 100;

  const isOwnListing =
    isAuthenticated &&
    listing.host &&
    (typeof listing.host === 'string' ? listing.host === user?._id : listing.host._id === user?._id);

  const handleSelectRange = (nextRange) => {
    setErrorMsg('');
    if (nextRange?.from && nextRange?.to && rangeOverlapsBooked(nextRange, bookedIntervals)) {
      setErrorMsg('Your selection includes already-booked dates. Please choose a contiguous open range.');
      setRange({ from: nextRange.from, to: undefined });
      return;
    }
    setRange(nextRange || { from: undefined, to: undefined });
  };

  const handleReserve = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (!isAuthenticated) {
      showToast('Please sign in to reserve this stay.', 'info');
      navigate('/login', { state: { from: `/listings/${listing._id}` } });
      return;
    }

    if (isOwnListing) {
      setErrorMsg('You cannot reserve your own listing.');
      return;
    }

    if (!range?.from || !range?.to || nights < 1) {
      setErrorMsg('Please select both check-in and check-out dates (at least 1 night).');
      return;
    }

    if (hasOverlap) {
      setErrorMsg('Selected dates conflict with an existing booking. Please choose open dates.');
      return;
    }

    setSubmitting(true);
    try {
      await bookingService.createBooking({
        listingId: listing._id,
        checkIn: formatIso(range.from),
        checkOut: formatIso(range.to),
        guests: Number(guests),
        specialRequests: specialRequests.trim(),
      });
      showToast('Reservation confirmed! View your stay in Trips.', 'success');
      await loadAvailability(true);
      navigate('/trips');
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Could not complete reservation.');
      setErrorMsg(msg);
      if (error?.response?.status === 409) {
        await loadAvailability(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-lg sm:p-6 lg:sticky lg:top-24">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <p className="text-neutral-900">
          <span className="text-2xl font-extrabold">{formatINR(listing.pricePerNight)}</span>{' '}
          <span className="text-sm text-neutral-600">night</span>
        </p>
        <StarRating rating={listing.averageRating} count={listing.reviewCount} size="md" />
      </div>

      <form onSubmit={handleReserve} className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/40 p-2">
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
              Select dates
            </span>
            {availabilityLoading ? (
              <span className="text-[11px] text-neutral-500">Checking availability...</span>
            ) : (
              <span className="text-[11px] text-neutral-500">
                {bookedRanges.length > 0
                  ? `${bookedRanges.length} booked range(s) blocked`
                  : 'Wide open'}
              </span>
            )}
          </div>
          <div className="flex justify-center overflow-x-auto">
            <DayPicker
              mode="range"
              selected={range}
              onSelect={handleSelectRange}
              disabled={disabledMatchers}
              excludeDisabled
              numberOfMonths={1}
              className="text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-300 bg-white p-3 text-xs">
          <div>
            <span className="block font-bold uppercase tracking-wide text-neutral-500">Check-in</span>
            <span className="mt-0.5 block font-semibold text-neutral-900">
              {range?.from ? format(range.from, 'MMM d, yyyy') : 'Add date'}
            </span>
          </div>
          <div className="border-l border-neutral-200 pl-3">
            <span className="block font-bold uppercase tracking-wide text-neutral-500">Check-out</span>
            <span className="mt-0.5 block font-semibold text-neutral-900">
              {range?.to ? format(range.to, 'MMM d, yyyy') : 'Add date'}
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="booking-guests" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
            Guests (max {listing.maxGuests})
          </label>
          <select
            id="booking-guests"
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          >
            {Array.from({ length: listing.maxGuests }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                {num} {num === 1 ? 'guest' : 'guests'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="booking-requests" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
            Special requests (optional)
          </label>
          <textarea
            id="booking-requests"
            rows={2}
            maxLength={500}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Arrival time, travel notes..."
            className="w-full resize-none rounded-xl border border-neutral-300 px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || isOwnListing}
          className="btn-brand-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-55"
        >
          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          {isOwnListing
            ? 'This is your listing'
            : submitting
              ? 'Confirming booking...'
              : 'Reserve stay'}
        </button>

        {nights > 0 && (
          <div className="space-y-2 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between text-neutral-700">
              <span>
                {formatINR(listing.pricePerNight)} × {nights} {nights === 1 ? 'night' : 'nights'}
              </span>
              <span>{formatINR(nightlyTotal, { decimals: true })}</span>
            </div>
            {cleaningFee > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span>Cleaning fee</span>
                <span>{formatINR(cleaningFee, { decimals: true })}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-700">
              <span>StayNest service fee (12%)</span>
              <span>{formatINR(serviceFee, { decimals: true })}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 font-bold text-neutral-900">
              <span>Total</span>
              <span>{formatINR(totalPrice, { decimals: true })}</span>
            </div>
          </div>
        )}
      </form>
    </aside>
  );
}
