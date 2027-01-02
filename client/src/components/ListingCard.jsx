import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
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
      className="card-hover-lift group flex flex-col rounded-[26px] border border-neutral-200/70 bg-white p-2 shadow-[0_4px_18px_rgba(18,18,21,0.03)] transition-shadow duration-300 hover:border-neutral-300/90 hover:shadow-[0_14px_34px_rgba(18,18,21,0.08)]"
      onMouseEnter={() => {
        onHover?.(listing._id);
        prefetchDetail();
      }}
      onFocusCapture={prefetchDetail}
      onMouseLeave={() => onHover?.(null)}
    >
      <Link to={`/listings/${listing._id}`} className="block space-y-2.5">
        <div className="card-sheen relative overflow-hidden rounded-[20px]">
          <OptimizedImage
            key={`${listing._id}-${imageIndex}`}
            src={images[imageIndex]}
            alt={`${listing.title} in ${listing.city}, ${listing.country}`}
            priority={priority && imageIndex === 0}
            aspectClass={compact ? 'aspect-[20/19]' : 'aspect-[4/3]'}
            className="photo-swap transition duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.06]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 via-black/10 to-transparent"
          />

          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-[0_4px_12px_rgba(0,0,0,0.14)] backdrop-blur-sm">
            {isGuestFavourite && (
              <Sparkles className="h-3 w-3 text-[#d99b52]" aria-hidden="true" />
            )}
            <span>{isGuestFavourite ? 'Guest favourite' : listing.category}</span>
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
            className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-sm transition hover:scale-110 hover:bg-black/35"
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
              className={`h-[18px] w-[18px] drop-shadow-sm ${
                isSaved ? 'heart-pop fill-brand text-brand' : 'fill-black/25 text-white'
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
                      idx === imageIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-1 px-1.5 pb-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-bold text-neutral-900">
              {listing.city}, {listing.country}
            </h3>
            <StarRating rating={listing.averageRating} count={listing.reviewCount} />
          </div>
          <p className="truncate text-sm text-neutral-600">{listing.title}</p>

          <div className="flex items-center justify-between gap-1.5 pt-1.5">
            <p className="truncate text-[11px] font-medium text-neutral-500">
              {listing.propertyType} · {listing.maxGuests} guests
            </p>
            <p className="shrink-0 rounded-full bg-[#f6f3ee] px-2.5 py-0.5 text-[11px] text-neutral-900 transition-colors duration-200 group-hover:bg-neutral-900 group-hover:text-white">
              <span className="font-extrabold">{formatINR(listing.pricePerNight)}</span>
              <span className="text-neutral-500 group-hover:text-neutral-300">/nt</span>
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
