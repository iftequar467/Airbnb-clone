import { useState, useEffect } from 'react';
import { Search, MapPin, Calendar, Users, X } from 'lucide-react';

export default function SearchBar({
  values,
  onChange,
  onSubmit,
  onClear,
  hasActiveSearch,
}) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 180) {
        setCompact(true);
      } else if (window.scrollY < 100) {
        setCompact(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleFormSubmit = (event) => {
    event.preventDefault();
    onSubmit?.();
  };

  if (compact) {
    return (
      <div className="sticky top-[4.8rem] z-30 flex justify-center py-2 animate-fade-in">
        <button
          type="button"
          onClick={() => {
            setCompact(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex max-w-full items-center gap-3 rounded-full border border-neutral-200/80 bg-white/95 py-2 pr-2 pl-5 text-sm shadow-[0_10px_30px_rgba(18,18,21,0.12)] backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(18,18,21,0.16)]"
        >
          <span className="truncate font-semibold text-neutral-900">
            {values.q || 'Anywhere'}
          </span>
          <span className="h-4 w-px bg-neutral-200" aria-hidden="true" />
          <span className="hidden truncate font-medium text-neutral-600 sm:inline">
            {values.checkIn && values.checkOut
              ? `${values.checkIn} – ${values.checkOut}`
              : 'Any week'}
          </span>
          <span className="hidden h-4 w-px bg-neutral-200 sm:inline" aria-hidden="true" />
          <span className="hidden text-neutral-500 sm:inline">
            {values.guests ? `${values.guests}+ guests` : 'Add guests'}
          </span>
          <span className="btn-brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      role="search"
      aria-label="Search stays"
      className="animate-search-expand relative mx-auto w-full rounded-3xl border border-white/80 bg-white/92 p-2 shadow-[0_18px_50px_rgba(18,18,21,0.09)] ring-1 ring-neutral-900/5 backdrop-blur-xl transition duration-300 hover:shadow-[0_22px_56px_rgba(18,18,21,0.12)] lg:rounded-full"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.05fr_auto] lg:items-center lg:gap-0">
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 transition hover:bg-neutral-100/70 focus-within:bg-neutral-100 sm:col-span-2 lg:col-span-1 lg:rounded-full">
          <MapPin className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-location"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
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

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2.5 transition hover:bg-neutral-100/70 focus-within:bg-neutral-100 lg:rounded-full lg:border-t-0 lg:border-l">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-500 lg:hidden" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-checkin"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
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

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2.5 transition hover:bg-neutral-100/70 focus-within:bg-neutral-100 lg:rounded-full lg:border-t-0 lg:border-l">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-500 lg:hidden" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-checkout"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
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

        <div className="flex items-center gap-2 rounded-2xl border-t border-neutral-100 px-4 py-2.5 transition hover:bg-neutral-100/70 focus-within:bg-neutral-100 lg:rounded-full lg:border-t-0 lg:border-l">
          <Users className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-guests"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
            >
              Guests
            </label>
            <select
              id="search-guests"
              value={values.guests}
              onChange={(e) => onChange({ guests: e.target.value })}
              className="w-full bg-transparent text-sm text-neutral-900 focus:outline-none"
            >
              <option value="">Add guests</option>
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
            className="btn-brand-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-sm lg:w-auto"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
