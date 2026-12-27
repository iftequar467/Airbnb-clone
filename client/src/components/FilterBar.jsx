import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const PROPERTY_TYPES = [
  'All',
  'Entire home',
  'Apartment',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Studio',
  'Private room',
];

const QUICK_AMENITIES = [
  'Wi-Fi',
  'Kitchen',
  'Air conditioning',
  'Pool',
  'Hot tub',
  'Free parking',
  'Dedicated workspace',
  'Fireplace',
  'Beach access',
  'Mountain view',
  'Washer',
  'Pets allowed',
  'Self check-in',
];

export default function FilterBar({ open, filters, onClose, onApply }) {
  const dialogRef = useRef(null);
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const toggleAmenity = (amenity) => {
    const current = draft.amenities || [];
    const next = current.includes(amenity)
      ? current.filter((item) => item !== amenity)
      : [...current, amenity];
    setDraft((prev) => ({ ...prev, amenities: next }));
  };

  const handleReset = () => {
    setDraft({
      minPrice: '',
      maxPrice: '',
      propertyType: 'All',
      bedrooms: '',
      amenities: [],
      sort: 'rating_desc',
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onApply(draft);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="filters-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[88dvh] w-[min(94dvw,38rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h1 id="filters-dialog-title" className="text-base font-bold text-neutral-900">
            Filters
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-neutral-900">Price range per night (USD)</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-neutral-600">
                  Minimum
                </label>
                <input
                  id="filter-min-price"
                  type="number"
                  min="0"
                  placeholder="$0"
                  value={draft.minPrice}
                  onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-neutral-600">
                  Maximum
                </label>
                <input
                  id="filter-max-price"
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={draft.maxPrice}
                  onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t border-neutral-100 pt-5">
            <h2 className="text-sm font-bold text-neutral-900">Property type &amp; bedrooms</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="filter-property-type" className="mb-1 block text-xs font-medium text-neutral-600">
                  Property type
                </label>
                <select
                  id="filter-property-type"
                  value={draft.propertyType}
                  onChange={(e) => setDraft((prev) => ({ ...prev, propertyType: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === 'All' ? 'Any type' : type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-bedrooms" className="mb-1 block text-xs font-medium text-neutral-600">
                  Minimum bedrooms
                </label>
                <select
                  id="filter-bedrooms"
                  value={draft.bedrooms}
                  onChange={(e) => setDraft((prev) => ({ ...prev, bedrooms: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <option key={num} value={num}>
                      {num}+ bedrooms
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t border-neutral-100 pt-5">
            <h2 className="text-sm font-bold text-neutral-900">Sort by</h2>
            <select
              aria-label="Sort listings"
              value={draft.sort}
              onChange={(e) => setDraft((prev) => ({ ...prev, sort: e.target.value }))}
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            >
              <option value="newest">Newest listings</option>
              <option value="rating_desc">Top rated</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
            </select>
          </section>

          <section className="space-y-3 border-t border-neutral-100 pt-5">
            <h2 className="text-sm font-bold text-neutral-900">Amenities</h2>
            <div className="flex flex-wrap gap-2">
              {QUICK_AMENITIES.map((amenity) => {
                const selected = (draft.amenities || []).includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAmenity(amenity)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 px-6 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="text-sm font-semibold text-neutral-700 underline underline-offset-4 hover:text-neutral-950"
          >
            Clear all
          </button>
          <button
            type="submit"
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Apply filters
          </button>
        </div>
      </form>
    </dialog>
  );
}
