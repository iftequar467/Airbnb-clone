import { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Upload, Loader2, Star, Link2, ImagePlus } from 'lucide-react';
import { processListingPhotoFile } from '../utils/imageUpload';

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
  images: [],
};

export default function HostListingForm({ open, initialListing, onClose, onSave, saving }) {
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [urlDraft, setUrlDraft] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setUrlDraft('');
    setIsDragging(false);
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
        images: initialListing.images?.length ? initialListing.images : [],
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

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remaining = 10 - form.images.length;
    if (remaining <= 0) {
      setError('You can add up to 10 photos per listing.');
      return;
    }

    const batch = files.slice(0, remaining);
    setError('');
    setUploadingPhotos(true);
    try {
      const processed = [];
      for (const file of batch) {
        const dataUrl = await processListingPhotoFile(file);
        processed.push(dataUrl);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...processed].slice(0, 10),
      }));
      if (files.length > remaining) {
        setError(`Only the first ${remaining} photo(s) were added (max 10 per listing).`);
      }
    } catch (err) {
      setError(err?.message || 'Could not process one or more selected images.');
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (form.images.length >= 10) {
      setError('You can add up to 10 photos per listing.');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setError('Image URL must start with http:// or https://.');
      return;
    }
    setError('');
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setUrlDraft('');
  };

  const makeCoverPhoto = (index) => {
    setForm((prev) => {
      if (index <= 0 || index >= prev.images.length) return prev;
      const next = [...prev.images];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return { ...prev, images: next };
    });
  };

  const removePhoto = (index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const pendingUrl = urlDraft.trim();
    const combined = pendingUrl
      ? [...form.images, pendingUrl]
      : [...form.images];
    const cleanedImages = combined.map((url) => url.trim()).filter(Boolean).slice(0, 10);

    if (cleanedImages.length === 0) {
      setError('Upload at least one photo or paste a valid image URL (https://...).');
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

          <div className="space-y-3 border-t border-neutral-100 pt-4">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="sr-only"
              aria-label="Upload listing photos"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Photos ({form.images.length} / 10)
              </span>
              <button
                type="button"
                disabled={uploadingPhotos || form.images.length >= 10}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-neutral-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadingPhotos ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {uploadingPhotos ? 'Processing...' : 'Upload photos'}
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => {
                if (!uploadingPhotos && form.images.length < 10) {
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition ${
                isDragging
                  ? 'border-brand bg-brand-soft/45'
                  : 'border-neutral-300 bg-neutral-50/75 hover:border-neutral-500 hover:bg-neutral-50'
              }`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-700 shadow-xs">
                {uploadingPhotos ? (
                  <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <p className="text-xs font-semibold text-neutral-800">
                {uploadingPhotos
                  ? 'Optimizing selected photos...'
                  : 'Click to upload photos or drag and drop here'}
              </p>
              <p className="text-[11px] text-neutral-500">
                JPG, PNG, WebP, or GIF · multiple photos supported · up to 8 MB each
              </p>
            </div>

            {form.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {form.images.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(-16)}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                  >
                    <img
                      src={src}
                      alt={`Listing photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-neutral-900 shadow-xs">
                      {idx === 0 ? 'Cover' : src.startsWith('data:') ? 'Uploaded' : 'URL'}
                    </span>
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => makeCoverPhoto(idx)}
                          title="Set as cover photo"
                          aria-label={`Set photo ${idx + 1} as cover`}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow-xs transition hover:bg-neutral-900 hover:text-white"
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        title="Remove photo"
                        aria-label={`Remove photo ${idx + 1}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-red-600 shadow-xs transition hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="listing-photo-url-draft"
                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500"
              >
                <Link2 className="h-3 w-3" aria-hidden="true" />
                Or paste an image URL (https://)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="listing-photo-url-draft"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  disabled={!urlDraft.trim() || form.images.length >= 10}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-900 disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add URL
                </button>
              </div>
            </div>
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
            disabled={saving || uploadingPhotos}
            className="btn-brand-gradient rounded-full px-6 py-2 text-sm font-semibold text-white transition disabled:opacity-55"
          >
            {saving ? 'Saving...' : initialListing ? 'Save changes' : 'Publish listing'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
