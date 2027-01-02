import { useState, useMemo } from 'react';
import { Star, Trash2, Pencil, Search, X } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

const BREAKDOWN_LABELS = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'communication', label: 'Communication' },
  { key: 'location', label: 'Location' },
  { key: 'value', label: 'Value' },
];

export default function ReviewList({
  reviews = [],
  summary,
  onEditReview,
  onDeleteReview,
  deletingId,
}) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [minStars, setMinStars] = useState('all');

  const count = summary?.reviewCount || 0;
  const average = summary?.averageRating || 0;
  const breakdown = summary?.ratingBreakdown || {};

  const filteredReviews = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return reviews.filter((review) => {
      if (minStars === '5' && review.rating < 4.9) return false;
      if (minStars === '4' && review.rating < 4) return false;
      if (minStars === 'below4' && review.rating >= 4) return false;
      if (trimmed) {
        const hay = `${review.comment || ''} ${review.guest?.name || ''}`.toLowerCase();
        return hay.includes(trimmed);
      }
      return true;
    });
  }, [reviews, query, minStars]);

  if (count === 0 && reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center">
        <Star className="mx-auto mb-2 h-6 w-6 text-neutral-400" aria-hidden="true" />
        <p className="text-sm font-semibold text-neutral-800">No reviews yet</p>
        <p className="mt-1 text-xs text-neutral-500">
          Reviews appear here after guests complete a stay at this property.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Star className="h-6 w-6 fill-neutral-900 text-neutral-900" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-neutral-900">
              {Number(average).toFixed(2).replace(/\.00$/, '')} · {count}{' '}
              {count === 1 ? 'review' : 'reviews'}
            </h2>
          </div>

          {reviews.length >= 2 && (
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reviews"
                aria-label="Search reviews"
                className="w-full rounded-full border border-neutral-300 bg-white py-2 pr-8 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear review search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {BREAKDOWN_LABELS.map(({ key, label }) => {
            const score = Number(breakdown[key] || 0);
            const percent = Math.min(100, Math.max(0, (score / 5) * 100));
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium text-neutral-700">
                  <span>{label}</span>
                  <span className="font-bold text-neutral-900">{score.toFixed(1)}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                  <div
                    className="bar-fill-x h-full rounded-full bg-neutral-900"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {reviews.length >= 2 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reviews by rating">
            {[
              { id: 'all', label: `All (${reviews.length})` },
              { id: '5', label: '5★ top stays' },
              { id: '4', label: '4★ & up' },
              { id: 'below4', label: 'Under 4★' },
            ].map((chip) => {
              const active = minStars === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMinStars(chip.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-700'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filteredReviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-8 text-center">
          <p className="text-sm font-semibold text-neutral-800">No matching reviews</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setMinStars('all');
            }}
            className="mt-2 text-xs font-semibold text-brand hover:underline"
          >
            Reset review filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredReviews.map((review) => {
            const isAuthor = user && review.guest && review.guest._id === user._id;
            return (
              <article
                key={review._id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-neutral-300 hover:shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {review.guest?.avatar ? (
                        <img
                          src={review.guest.avatar}
                          alt={review.guest.name}
                          className="h-10 w-10 rounded-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-900 text-sm font-bold text-white">
                          {review.guest?.name?.charAt(0).toUpperCase() || 'G'}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {review.guest?.name || 'Guest'}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {review.createdAt ? format(new Date(review.createdAt), 'MMMM yyyy') : ''}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-900">
                      <Star className="h-3 w-3 fill-neutral-900 text-neutral-900" aria-hidden="true" />
                      {Number(review.rating).toFixed(1)}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-neutral-700">{review.comment}</p>
                </div>

                {isAuthor && (onEditReview || onDeleteReview) && (
                  <div className="flex justify-end gap-4 pt-1">
                    {onEditReview && (
                      <button
                        type="button"
                        onClick={() => onEditReview(review)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 transition hover:text-neutral-950"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    )}
                    {onDeleteReview && (
                      <button
                        type="button"
                        disabled={deletingId === review._id}
                        onClick={() => onDeleteReview(review._id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 transition hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {deletingId === review._id ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
