import { Search, MapPin, Calendar, Users, X } from 'lucide-react';

export default function SearchBar({
  values,
  onChange,
  onSubmit,
  onClear,
  hasActiveSearch,
}) {
  const handleFormSubmit = (event) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      role="search"
      aria-label="Search stays"
      className="mx-auto w-full max-w-4xl rounded-3xl border border-neutral-200 bg-white p-2 shadow-sm transition hover:shadow-md lg:rounded-full"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr_0.85fr_auto] lg:items-center lg:gap-0">
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl px-4 py-2 transition focus-within:bg-neutral-50 sm:col-span-2 lg:col-span-1 lg:rounded-full">
          <MapPin className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-location"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700"
            >
              Where
            </label>
            <input
              id="search-location"
              type="text"
              value={values.q}
              onChange={(e) => onChange({ q: e.target.value })}
              placeholder="Search destinations"
              className="w-full min-w-0 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2 lg:rounded-none lg:border-t-0 lg:border-l">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-500 lg:hidden" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-checkin"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700"
            >
              Check in
            </label>
            <input
              id="search-checkin"
              type="date"
              value={values.checkIn}
              onChange={(e) => onChange({ checkIn: e.target.value })}
              className="w-full bg-transparent text-sm text-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2 lg:rounded-none lg:border-t-0 lg:border-l">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-500 lg:hidden" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-checkout"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700"
            >
              Check out
            </label>
            <input
              id="search-checkout"
              type="date"
              value={values.checkOut}
              min={values.checkIn || undefined}
              onChange={(e) => onChange({ checkOut: e.target.value })}
              className="w-full bg-transparent text-sm text-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2 lg:rounded-none lg:border-t-0 lg:border-l">
          <Users className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-guests"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700"
            >
              Guests
            </label>
            <select
              id="search-guests"
              value={values.guests}
              onChange={(e) => onChange({ guests: e.target.value })}
              className="w-full bg-transparent text-sm text-neutral-900 focus:outline-none"
            >
              <option value="">Any</option>
              {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                <option key={num} value={num}>
                  {num}+ {num === 1 ? 'guest' : 'guests'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 px-1 pb-1 lg:pr-1 lg:pb-0">
          {hasActiveSearch && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search filters"
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark lg:w-auto"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
