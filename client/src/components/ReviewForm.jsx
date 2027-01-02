import { useState, useEffect, useRef } from 'react';
import { Star, X } from 'lucide-react';
import { reviewService } from '../services/reviewService';
import { getApiErrorMessage } from '../services/api';

const SUB_CATEGORIES = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'communication', label: 'Communication' },
  { key: 'location', label: 'Location' },
  { key: 'value', label: 'Value' },
];

export default function ReviewForm({
  open,
  booking,
  initialReview = null,
  onClose,
  onSubmitted,
}) {
  const isEditing = Boolean(initialReview);
  const dialogRef = useRef(null);
  const [rating, setRating] = useState(5);
  const [subRatings, setSubRatings] = useState({
    cleanliness: 5,
    accuracy: 5,
    communication: 5,
    location: 5,
    value: 5,
  });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialReview) {
      setRating(Math.round(initialReview.rating || 5));
      setSubRatings({
        cleanliness: Math.round(initialReview.ratings?.cleanliness ?? initialReview.rating ?? 5),
        accuracy: Math.round(initialReview.ratings?.accuracy ?? initialReview.rating ?? 5),
        communication: Math.round(initialReview.ratings?.communication ?? initialReview.rating ?? 5),
        location: Math.round(initialReview.ratings?.location ?? initialReview.rating ?? 5),
        value: Math.round(initialReview.ratings?.value ?? initialReview.rating ?? 5),
      });
      setComment(initialReview.comment || '');
    } else {
      setRating(5);
      setSubRatings({ cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 5 });
      setComment('');
    }
    setError('');
  }, [open, initialReview]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (comment.trim().length < 10) {
      setError('Please write at least 10 characters sharing your stay experience.');
      return;
    }

    setSubmitting(true);
    try {
      let result;
      if (isEditing) {
        result = await reviewService.updateReview(initialReview._id, {
          rating,
          ratings: subRatings,
          comment: comment.trim(),
        });
      } else {
        const listingId =
          typeof booking.listing === 'string' ? booking.listing : booking.listing._id;
        result = await reviewService.createReview(listingId, {
          bookingId: booking._id,
          rating,
          ratings: subRatings,
          comment: comment.trim(),
        });
      }
      onSubmitted?.(result);
      onClose?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save your review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="review-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-[min(94dvw,32rem)] overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h1 id="review-dialog-title" className="text-base font-bold text-neutral-900">
              {isEditing ? 'Edit your review' : 'Review your stay'}
            </h1>
            {booking?.listing?.title && (
              <p className="text-xs text-neutral-500">{booking.listing.title}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-5 overflow-y-auto px-6 py-5">
          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">
              Overall rating
            </span>
            <div className="flex items-center gap-1.5" role="group" aria-label="Overall star rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`${value} star${value === 1 ? '' : 's'}`}
                  aria-pressed={rating >= value}
                  className="rounded-lg p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      rating >= value ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-bold text-neutral-900">{rating} / 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SUB_CATEGORIES.map(({ key, label }) => (
              <div key={key}>
                <label htmlFor={`review-${key}`} className="mb-1 block text-xs font-medium text-neutral-700">
                  {label}
                </label>
                <select
                  id={`review-${key}`}
                  value={subRatings[key]}
                  onChange={(e) =>
                    setSubRatings((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((val) => (
                    <option key={val} value={val}>
                      {val} star{val === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="review-comment" className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
              Your review
            </label>
            <textarea
              id="review-comment"
              rows={4}
              required
              minLength={10}
              maxLength={1500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What stood out about the space, location, or host?"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-brand-gradient rounded-full px-5 py-2 text-sm font-semibold text-white disabled:opacity-55"
          >
            {submitting
              ? isEditing
                ? 'Saving...'
                : 'Submitting...'
              : isEditing
                ? 'Save changes'
                : 'Submit review'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
