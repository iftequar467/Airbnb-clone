import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import OptimizedImage from './OptimizedImage';
import StarRating from './StarRating';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { listingService } from '../services/listingService';
import { reviewService } from '../services/reviewService';
import { formatINR } from '../utils/currency';

export default function ListingCard({ listing, priority = false, onHover, compact = false }) {
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [imageIndex, setImageIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const prefetchedRef = useRef(false);

  const prefetchDetail = () => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    listingService.getListingById(listing._id).catch(() => {});
    reviewService.getListingReviews(listing._id).catch(() => {});
    listingService.getAvailability(listing._id).catch(() => {});
  };

  const images = listing.images?.length ? listing.images : [''];
  const isSaved = wishlistIds.has(listing._id);
  const isGuestFavourite = listing.averageRating >= 4.8 && listing.reviewCount >= 1;

  const handleToggleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      showToast('Sign in to save stays to your wishlist.', 'info');
      navigate('/login');
      return;
    }

    if (saving) return;
    const optimisticNext = !isSaved;
    if (optimisticNext) setBurstKey((k) => k + 1);
    setSaving(true);
    try {
      const saved = await toggleWishlist(listing._id);
      showToast(saved ? 'Saved to wishlists.' : 'Removed from wishlists.', 'info');
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not update wishlist.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const stepImage = (event, direction) => {
    event.preventDefault();
    event.stopPropagation();
    setImageIndex((prev) => (prev + direction + images.length) % images.length);
  };

  return (
    <article
      className="card-hover-lift group flex flex-col"
      onMouseEnter={() => {
        onHover?.(listing._id);
        prefetchDetail();
      }}
      onFocusCapture={prefetchDetail}
      onMouseLeave={() => onHover?.(null)}
    >
      <Link to={`/listings/${listing._id}`} className="block space-y-2.5">
        <div className="relative overflow-hidden rounded-2xl">
          <OptimizedImage
            key={`${listing._id}-${imageIndex}`}
            src={images[imageIndex]}
            alt={`${listing.title} in ${listing.city}, ${listing.country}`}
            priority={priority && imageIndex === 0}
            aspectClass={compact ? 'aspect-[20/19]' : 'aspect-[4/3]'}
            className="photo-swap transition duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.04]"
          />

          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-xs">
            {isGuestFavourite ? 'Guest favourite' : listing.category}
          </span>

          <button
            type="button"
            onClick={handleToggleWishlist}
            disabled={saving}
            aria-label={
              isSaved
                ? `Remove ${listing.title} from wishlist`
                : `Save ${listing.title} to wishlist`
            }
            aria-pressed={isSaved}
            className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/15 text-white backdrop-blur-[2px] transition hover:scale-110 hover:bg-black/30"
          >
            {burstKey > 0 && isSaved && (
              <span
                key={`ring-${burstKey}`}
                aria-hidden="true"
                className="heart-ring pointer-events-none absolute inset-0 rounded-full border-2 border-brand"
              />
            )}
            <Heart
              key={`heart-${burstKey}-${isSaved ? 'on' : 'off'}`}
              className={`h-[19px] w-[19px] drop-shadow-sm ${
                isSaved ? 'heart-pop fill-brand text-brand' : 'fill-black/30 text-white'
              }`}
              aria-hidden="true"
            />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => stepImage(e, -1)}
                aria-label="Previous photo"
                className="absolute top-1/2 left-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-neutral-900 opacity-0 shadow-md transition duration-200 hover:scale-105 hover:bg-white group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => stepImage(e, 1)}
                aria-label="Next photo"
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-neutral-900 opacity-0 shadow-md transition duration-200 hover:scale-105 hover:bg-white group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="pointer-events-none absolute right-0 bottom-2.5 left-0 flex justify-center gap-1.5">
                {images.slice(0, 5).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full shadow-xs transition-all duration-200 ${
                      idx === imageIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-0.5 px-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-bold text-neutral-900">
              {listing.city}, {listing.country}
            </h3>
            <StarRating rating={listing.averageRating} count={listing.reviewCount} />
          </div>
          <p className="truncate text-sm text-neutral-600">{listing.title}</p>
          <p className="text-xs text-neutral-500">
            {listing.propertyType} · Up to {listing.maxGuests} guests
          </p>
          <p className="pt-1 text-sm text-neutral-900">
            <span className="font-bold underline decoration-neutral-300 underline-offset-4 transition group-hover:decoration-neutral-900">
              {formatINR(listing.pricePerNight)}
            </span>{' '}
            <span className="text-neutral-600">night</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
