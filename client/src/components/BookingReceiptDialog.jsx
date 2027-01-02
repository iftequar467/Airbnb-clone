import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { X, Printer, Home, Calendar, Users, MapPin } from 'lucide-react';
import { formatINR } from '../utils/currency';

function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return format(new Date(y, m - 1, d), 'EEE, MMM d, yyyy');
}

export default function BookingReceiptDialog({ open, booking, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const listing = booking?.listing;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="receipt-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      {booking && (
        <div className="w-[min(94dvw,34rem)] overflow-hidden rounded-3xl bg-white shadow-2xl">
          <div className="no-print flex items-center justify-between border-b border-neutral-200 px-6 py-4">
            <h1 id="receipt-dialog-title" className="text-base font-bold text-neutral-900">
              Booking receipt
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="max-h-[78dvh] space-y-5 overflow-y-auto p-6 text-sm">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-brand">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
                    <Home className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-base font-extrabold text-neutral-900">StayNest</span>
                </div>
                <p className="text-xs text-neutral-500">
                  Confirmation ID:{' '}
                  <strong className="font-mono text-neutral-800">
                    {booking._id.slice(-8).toUpperCase()}
                  </strong>
                </p>
              </div>
              <span className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-bold capitalize text-neutral-800">
                {booking.status}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-neutral-900">
                {listing?.title || 'Listing unavailable'}
              </h2>
              {listing && (
                <p className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {listing.city}, {listing.country} · Hosted by {booking.host?.name || 'Host'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl bg-neutral-50 p-4 sm:grid-cols-2">
              <div className="space-y-0.5">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Check-in
                </span>
                <p className="text-sm font-semibold text-neutral-900">
                  {formatShortDate(booking.checkIn)}
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Check-out
                </span>
                <p className="text-sm font-semibold text-neutral-900">
                  {formatShortDate(booking.checkOut)}
                </p>
              </div>
              <div className="space-y-0.5 sm:col-span-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Guests &amp; Duration
                </span>
                <p className="text-sm font-semibold text-neutral-900">
                  {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'} · {booking.nights}{' '}
                  {booking.nights === 1 ? 'night' : 'nights'}
                </p>
              </div>
            </div>

            {booking.specialRequests && (
              <div className="rounded-2xl border border-neutral-200 p-3.5 text-xs text-neutral-700">
                <span className="mb-0.5 block font-bold uppercase tracking-wider text-neutral-500">
                  Special requests
                </span>
                {booking.specialRequests}
              </div>
            )}

            <div className="space-y-2 border-t border-neutral-200 pt-4">
              <div className="flex justify-between text-neutral-700">
                <span>
                  {formatINR(booking.pricePerNight)} × {booking.nights}{' '}
                  {booking.nights === 1 ? 'night' : 'nights'}
                </span>
                <span>{formatINR(booking.nightlyTotal, { decimals: true })}</span>
              </div>
              {booking.cleaningFee > 0 && (
                <div className="flex justify-between text-neutral-700">
                  <span>Cleaning fee</span>
                  <span>{formatINR(booking.cleaningFee, { decimals: true })}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-700">
                <span>StayNest service fee (12%)</span>
                <span>{formatINR(booking.serviceFee, { decimals: true })}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-extrabold text-neutral-900">
                <span>Total (INR)</span>
                <span>{formatINR(booking.totalPrice, { decimals: true })}</span>
              </div>
            </div>
          </div>

          <div className="no-print flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-brand-gradient inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print receipt
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
