import { Star } from 'lucide-react';

export default function StarRating({ rating = 0, count = 0, size = 'sm', showNew = true }) {
  const iconClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const textClass = size === 'md' ? 'text-sm' : 'text-xs';

  if (!count || !rating) {
    return showNew ? (
      <span className={`inline-flex items-center gap-1 font-medium text-neutral-600 ${textClass}`}>
        <Star className={`${iconClass} fill-neutral-800 text-neutral-800`} aria-hidden="true" />
        New
      </span>
    ) : null;
  }

  return (
    <span className={`inline-flex items-center gap-1 text-neutral-900 ${textClass}`}>
      <Star className={`${iconClass} fill-neutral-900 text-neutral-900`} aria-hidden="true" />
      <span className="font-semibold">{Number(rating).toFixed(2).replace(/\.00$/, '')}</span>
      {count > 0 && size === 'md' && (
        <span className="text-neutral-500">
          ({count} {count === 1 ? 'review' : 'reviews'})
        </span>
      )}
    </span>
  );
}
