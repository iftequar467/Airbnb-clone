import { SearchX } from 'lucide-react';

export default function EmptyState({
  icon,
  title = 'No results found',
  description = 'Try adjusting your search criteria or clearing active filters to see more stays.',
  actionLabel,
  onAction,
}) {
  const IconComponent = icon || SearchX;
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-neutral-200">
        <IconComponent className="h-6 w-6 text-neutral-600" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-neutral-600">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
