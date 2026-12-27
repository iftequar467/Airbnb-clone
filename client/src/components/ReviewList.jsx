import { Star, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

const BREAKDOWN_LABELS = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'communication', label: 'Communication' },
  { key: 'location', label: 'Location' },
  { key: 'value', label: 'Value' },
];

export default function ReviewList({ reviews = [], summary, onDeleteReview, deletingId }) {
  const { user } = useAuth();
  const count = summary?.reviewCount || 0;
  const average = summary?.averageRating || 0;
  const breakdown = summary?.ratingBreakdown || {};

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
        <div className="flex items-center gap-2.5">
          <Star className="h-6 w-6 fill-neutral-900 text-neutral-900" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-neutral-900">
            {Number(average).toFixed(2).replace(/\.00$/, '')} · {count}{' '}
            {count === 1 ? 'review' : 'reviews'}
          </h2>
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
                    className="h-full rounded-full bg-neutral-900 transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {reviews.map((review) => {
          const isAuthor = user && review.guest && review.guest._id === user._id;
          return (
            <article
              key={review._id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-5"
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

              {isAuthor && onDeleteReview && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={deletingId === review._id}
                    onClick={() => onDeleteReview(review._id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 transition hover:text-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {deletingId === review._id ? 'Deleting...' : 'Delete review'}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
