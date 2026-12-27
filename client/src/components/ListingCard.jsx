import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import OptimizedImage from './OptimizedImage';
import StarRating from './StarRating';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { formatINR } from '../utils/currency';

export default function ListingCard({ listing, priority = false, onHover }) {
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [imageIndex, setImageIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const images = listing.images?.length ? listing.images : [''];
  const isSaved = wishlistIds.has(listing._id);

  const handleToggleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      showToast('Sign in to save stays to your wishlist.', 'info');
      navigate('/login');
      return;
    }

    if (saving) return;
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
      className="group flex flex-col"
      onMouseEnter={() => onHover?.(listing._id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <Link to={`/listings/${listing._id}`} className="block space-y-2.5">
        <div className="relative overflow-hidden rounded-2xl">
          <OptimizedImage
            src={images[imageIndex]}
            alt={`${listing.title} in ${listing.city}, ${listing.country}`}
            priority={priority && imageIndex === 0}
            aspectClass="aspect-[4/3]"
            className="transition duration-300 group-hover:scale-[1.03]"
          />

          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm backdrop-blur-xs">
            {listing.category}
          </span>

          <button
            type="button"
            onClick={handleToggleWishlist}
            disabled={saving}
            aria-label={isSaved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
            aria-pressed={isSaved}
            className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-xs transition hover:scale-105 hover:bg-black/40"
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? 'fill-brand text-brand' : 'text-white'}`}
              aria-hidden="true"
            />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => stepImage(e, -1)}
                aria-label="Previous photo"
                className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 opacity-0 shadow transition hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => stepImage(e, 1)}
                aria-label="Next photo"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 opacity-0 shadow transition hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="pointer-events-none absolute right-0 bottom-2.5 left-0 flex justify-center gap-1">
                {images.slice(0, 5).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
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
            <h2 className="truncate text-sm font-bold text-neutral-900">
              {listing.city}, {listing.country}
            </h2>
            <StarRating rating={listing.averageRating} count={listing.reviewCount} />
          </div>
          <p className="truncate text-sm text-neutral-600">{listing.title}</p>
          <p className="text-xs text-neutral-500">
            {listing.propertyType} · Up to {listing.maxGuests} guests
          </p>
          <p className="pt-1 text-sm text-neutral-900">
            <span className="font-bold">{formatINR(listing.pricePerNight)}</span>{' '}
            <span className="text-neutral-600">night</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
