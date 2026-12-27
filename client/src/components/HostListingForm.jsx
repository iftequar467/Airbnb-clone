import { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';

const CATEGORIES = [
  'Beachfront',
  'Cabins',
  'City',
  'Mountain',
  'Lakefront',
  'Luxury',
  'Countryside',
  'Tropical',
  'Tiny homes',
  'Design',
];

const PROPERTY_TYPES = [
  'Entire home',
  'Apartment',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Studio',
  'Private room',
];

const AMENITY_OPTIONS = [
  'Wi-Fi',
  'Kitchen',
  'Air conditioning',
  'Heating',
  'Washer',
  'Dryer',
  'Free parking',
  'Pool',
  'Hot tub',
  'Dedicated workspace',
  'TV',
  'Fireplace',
  'Patio or balcony',
  'BBQ grill',
  'Pets allowed',
  'Self check-in',
  'Beach access',
  'Mountain view',
];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'City',
  propertyType: 'Entire home',
  pricePerNight: 7500,
  cleaningFee: 1000,
  maxGuests: 2,
  bedrooms: 1,
  beds: 1,
  bathrooms: 1,
  address: '',
  city: '',
  state: '',
  country: '',
  lat: 19.076,
  lng: 72.8777,
  amenities: ['Wi-Fi', 'Kitchen'],
  images: [''],
};

export default function HostListingForm({ open, initialListing, onClose, onSave, saving }) {
  const dialogRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialListing) {
      setForm({
        title: initialListing.title || '',
        description: initialListing.description || '',
        category: initialListing.category || 'City',
        propertyType: initialListing.propertyType || 'Entire home',
        pricePerNight: initialListing.pricePerNight ?? 7500,
        cleaningFee: initialListing.cleaningFee ?? 0,
        maxGuests: initialListing.maxGuests ?? 2,
        bedrooms: initialListing.bedrooms ?? 1,
        beds: initialListing.beds ?? 1,
        bathrooms: initialListing.bathrooms ?? 1,
        address: initialListing.address || '',
        city: initialListing.city || '',
        state: initialListing.state || '',
        country: initialListing.country || '',
        lat: initialListing.lat ?? 19.076,
        lng: initialListing.lng ?? 72.8777,
        amenities: initialListing.amenities || [],
        images: initialListing.images?.length ? initialListing.images : [''],
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialListing]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => {
      const next = prev.amenities.includes(amenity)
        ? prev.amenities.filter((item) => item !== amenity)
        : [...prev.amenities, amenity];
      return { ...prev, amenities: next };
    });
  };

  const updateImageUrl = (index, value) => {
    setForm((prev) => {
      const next = [...prev.images];
      next[index] = value;
      return { ...prev, images: next };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const cleanedImages = form.images.map((url) => url.trim()).filter(Boolean);
    if (cleanedImages.length === 0) {
      setError('Add at least one valid image URL (https://...).');
      return;
    }

    try {
      await onSave({
        ...form,
        pricePerNight: Number(form.pricePerNight),
        cleaningFee: Number(form.cleaningFee),
        maxGuests: Number(form.maxGuests),
        bedrooms: Number(form.bedrooms),
        beds: Number(form.beds),
        bathrooms: Number(form.bathrooms),
        lat: Number(form.lat),
        lng: Number(form.lng),
        images: cleanedImages,
      });
    } catch (err) {
      setError(err?.message || 'Please check all fields and try again.');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="closerequest"
      aria-labelledby="host-listing-form-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90dvh] w-[min(95dvw,44rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h1 id="host-listing-form-title" className="text-lg font-bold text-neutral-900">
            {initialListing ? 'Edit listing' : 'Create new listing'}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing form"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
          <div>
            <label htmlFor="listing-title" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Title
            </label>
            <input
              id="listing-title"
              required
              minLength={5}
              maxLength={100}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Sunlit Cliffside Villa with Pool"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="listing-desc" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
              Description
            </label>
            <textarea
              id="listing-desc"
              rows={3}
              required
              minLength={20}
              maxLength={3000}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the atmosphere, layout, views, and neighborhood highlights..."
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="listing-category" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Category
              </label>
              <select
                id="listing-category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 focus:border-neutral-900 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="listing-type" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Property type
              </label>
              <select
                id="listing-type"
                value={form.propertyType}
                onChange={(e) => updateField('propertyType', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 focus:border-neutral-900 focus:outline-none"
              >
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="listing-price" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Nightly (₹)
              </label>
              <input
                id="listing-price"
                type="number"
                required
                min="1"
                value={form.pricePerNight}
                onChange={(e) => updateField('pricePerNight', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="listing-cleaning" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Cleaning (₹)
              </label>
              <input
                id="listing-cleaning"
                type="number"
                min="0"
                value={form.cleaningFee}
                onChange={(e) => updateField('cleaningFee', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="listing-guests" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Max guests
              </label>
              <input
                id="listing-guests"
                type="number"
                required
                min="1"
                max="32"
                value={form.maxGuests}
                onChange={(e) => updateField('maxGuests', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="listing-bedrooms" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Bedrooms
              </label>
              <input
                id="listing-bedrooms"
                type="number"
                min="0"
                value={form.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="listing-beds" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Beds
              </label>
              <input
                id="listing-beds"
                type="number"
                min="1"
                value={form.beds}
                onChange={(e) => updateField('beds', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="listing-baths" className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-600">
                Bathrooms
              </label>
              <input
                id="listing-baths"
                type="number"
                step="0.5"
                min="0.5"
                value={form.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-neutral-100 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-600">Location &amp; Map Coordinates</h2>
            <div>
              <label htmlFor="listing-address" className="mb-1 block text-xs font-medium text-neutral-700">
                Street address
              </label>
              <input
                id="listing-address"
                required
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="listing-city" className="mb-1 block text-xs font-medium text-neutral-700">
                  City
                </label>
                <input
                  id="listing-city"
                  required
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="listing-state" className="mb-1 block text-xs font-medium text-neutral-700">
                  State / Region
                </label>
                <input
                  id="listing-state"
                  value={form.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="listing-country" className="mb-1 block text-xs font-medium text-neutral-700">
                  Country
                </label>
                <input
                  id="listing-country"
                  required
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="listing-lat" className="mb-1 block text-xs font-medium text-neutral-700">
                  Latitude
                </label>
                <input
                  id="listing-lat"
                  type="number"
                  step="any"
                  required
                  min="-90"
                  max="90"
                  value={form.lat}
                  onChange={(e) => updateField('lat', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="listing-lng" className="mb-1 block text-xs font-medium text-neutral-700">
                  Longitude
                </label>
                <input
                  id="listing-lng"
                  type="number"
                  step="any"
                  required
                  min="-180"
                  max="180"
                  value={form.lng}
                  onChange={(e) => updateField('lng', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-neutral-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Photo URLs (https://)
              </span>
              {form.images.length < 10 && (
                <button
                  type="button"
                  onClick={() => updateField('images', [...form.images, ''])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add photo
                </button>
              )}
            </div>
            {form.images.map((url, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="url"
                  required={idx === 0}
                  value={url}
                  onChange={(e) => updateImageUrl(idx, e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  aria-label={`Image URL ${idx + 1}`}
                  className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 focus:border-neutral-900 focus:outline-none"
                />
                {form.images.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove image URL ${idx + 1}`}
                    onClick={() =>
                      updateField(
                        'images',
                        form.images.filter((_, i) => i !== idx)
                      )
                    }
                    className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2.5 border-t border-neutral-100 pt-4">
            <span className="block text-xs font-bold uppercase tracking-wider text-neutral-600">
              Amenities
            </span>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((amenity) => {
                const selected = form.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAmenity(amenity)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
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
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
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
            disabled={saving}
            className="rounded-full bg-brand px-6 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-55"
          >
            {saving ? 'Saving...' : initialListing ? 'Save changes' : 'Publish listing'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
