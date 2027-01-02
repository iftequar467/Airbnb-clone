import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Users,
  BedDouble,
  Bath,
  DoorOpen,
  Heart,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Share2,
  Check,
  Images,
} from 'lucide-react';
import { listingService } from '../services/listingService';
import { reviewService } from '../services/reviewService';
import { getApiErrorMessage } from '../services/api';
import { recordRecentListing } from '../utils/recentlyViewed';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import OptimizedImage from '../components/OptimizedImage';
import StarRating from '../components/StarRating';
import BookingWidget from '../components/BookingWidget';
import ListingMap from '../components/ListingMap';
import ReviewList from '../components/ReviewList';
import ReviewForm from '../components/ReviewForm';
import ErrorState from '../components/ErrorState';
import PhotoLightbox from '../components/PhotoLightbox';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();

  const [listing, setListing] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [bookedRanges, setBookedRanges] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  useDocumentTitle(listing ? listing.title : 'Stay details');

  useEffect(() => {
    if (listing?._id) {
      recordRecentListing(listing._id);
    }
  }, [listing?._id]);

  const handleShare = async () => {
    const url = window.location.href;
    const shareTitle = listing?.title || 'StayNest';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      showToast('Stay link copied to clipboard.', 'success');
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // User dismissed share dialog or clipboard blocked
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listingData, reviewsRes, availabilityRes] = await Promise.all([
        listingService.getListingById(id),
        reviewService.getListingReviews(id),
        listingService.getAvailability(id).catch(() => ({ bookedRanges: [] })),
      ]);
      setListing(listingData);
      setReviews(reviewsRes.data?.reviews || []);
      setReviewSummary(reviewsRes.data?.summary || null);
      setBookedRanges(availabilityRes?.bookedRanges || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load this listing.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save stays to your wishlist.', 'info');
      navigate('/login', { state: { from: `/listings/${id}` } });
      return;
    }
    try {
      const saved = await toggleWishlist(listing._id);
      showToast(saved ? 'Saved to wishlists.' : 'Removed from wishlists.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update wishlist.'), 'error');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setDeletingReviewId(reviewId);
    try {
      const result = await reviewService.deleteReview(reviewId);
      setReviews((prev) => prev.filter((item) => item._id !== reviewId));
      setReviewSummary(result.summary);
      setListing((prev) =>
        prev
          ? {
              ...prev,
              averageRating: result.summary.averageRating,
              reviewCount: result.summary.reviewCount,
              ratingBreakdown: result.summary.ratingBreakdown,
            }
          : prev
      );
      showToast('Review deleted.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete review.'), 'error');
    } finally {
      setDeletingReviewId(null);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-2/3 rounded skeleton" />
        <div className="h-96 w-full rounded-3xl skeleton" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.45fr_1fr]">
          <div className="h-64 rounded-2xl skeleton" />
          <div className="h-96 rounded-2xl skeleton" />
        </div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorState
          title="Listing unavailable"
          message={error || 'This listing could not be found.'}
          onRetry={fetchData}
        />
        <div className="mt-6 text-center">
          <Link to="/" className="text-sm font-semibold text-neutral-900 underline underline-offset-4">
            Back to all stays
          </Link>
        </div>
      </main>
    );
  }

  const images = listing.images || [];
  const isSaved = wishlistIds.has(listing._id);

  return (
    <main id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 transition hover:text-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to stays
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)] font-extrabold tracking-tight text-neutral-900">
              {listing.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
              <StarRating
                rating={reviewSummary?.averageRating ?? listing.averageRating}
                count={reviewSummary?.reviewCount ?? listing.reviewCount}
                size="md"
              />
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
                <MapPin className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                {listing.city}
                {listing.state ? `, ${listing.state}` : ''}, {listing.country}
              </span>
              <span aria-hidden="true">·</span>
              <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
                {listing.category}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900"
            >
              {copiedShare ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-neutral-700" aria-hidden="true" />
                  Share
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleSave}
              aria-pressed={isSaved}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900"
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-brand text-brand' : 'text-neutral-700'}`}
                aria-hidden="true"
              />
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Photo Gallery (click any photo for animated lightbox) */}
      <section aria-label="Property photos" className="relative">
        {images.length >= 5 ? (
          <div className="grid grid-cols-1 gap-2 overflow-hidden rounded-3xl md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group block overflow-hidden text-left md:col-span-2 md:row-span-2"
              aria-label="Open photo 1 fullscreen"
            >
              <OptimizedImage
                src={images[0]}
                alt={`${listing.title} main view`}
                priority
                aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]"
                sizes="(max-width: 768px) 100vw, 50vw"
                className="transition duration-500 group-hover:scale-[1.03]"
              />
            </button>
            {images.slice(1, 5).map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIndex(idx + 1)}
                className="group hidden overflow-hidden text-left md:block"
                aria-label={`Open photo ${idx + 2} fullscreen`}
              >
                <OptimizedImage
                  src={img}
                  alt={`${listing.title} photo ${idx + 2}`}
                  aspectClass="h-[210px]"
                  sizes="25vw"
                  className="transition duration-500 group-hover:scale-[1.04]"
                />
              </button>
            ))}
          </div>
        ) : images.length === 4 ? (
          <div className="grid grid-cols-1 gap-2 overflow-hidden rounded-3xl md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group block overflow-hidden text-left md:col-span-2 md:row-span-2"
              aria-label="Open photo 1 fullscreen"
            >
              <OptimizedImage
                src={images[0]}
                alt={`${listing.title} main view`}
                priority
                aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]"
                sizes="(max-width: 768px) 100vw, 50vw"
                className="transition duration-500 group-hover:scale-[1.03]"
              />
            </button>
            <button
              type="button"
              onClick={() => setLightboxIndex(1)}
              className="group hidden overflow-hidden text-left md:col-span-2 md:block"
              aria-label="Open photo 2 fullscreen"
            >
              <OptimizedImage
                src={images[1]}
                alt={`${listing.title} photo 2`}
                aspectClass="h-[210px] w-full"
                sizes="50vw"
                className="transition duration-500 group-hover:scale-[1.04]"
              />
            </button>
            <button
              type="button"
              onClick={() => setLightboxIndex(2)}
              className="group hidden overflow-hidden text-left md:block"
              aria-label="Open photo 3 fullscreen"
            >
              <OptimizedImage
                src={images[2]}
                alt={`${listing.title} photo 3`}
                aspectClass="h-[210px]"
                sizes="25vw"
                className="transition duration-500 group-hover:scale-[1.04]"
              />
            </button>
            <button
              type="button"
              onClick={() => setLightboxIndex(3)}
              className="group hidden overflow-hidden text-left md:block"
              aria-label="Open photo 4 fullscreen"
            >
              <OptimizedImage
                src={images[3]}
                alt={`${listing.title} photo 4`}
                aspectClass="h-[210px]"
                sizes="25vw"
                className="transition duration-500 group-hover:scale-[1.04]"
              />
            </button>
          </div>
        ) : images.length === 3 ? (
          <div className="grid grid-cols-1 gap-2 overflow-hidden rounded-3xl md:grid-cols-3 md:grid-rows-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group block overflow-hidden text-left md:col-span-2 md:row-span-2"
              aria-label="Open photo 1 fullscreen"
            >
              <OptimizedImage
                src={images[0]}
                alt={`${listing.title} main view`}
                priority
                aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]"
                sizes="(max-width: 768px) 100vw, 66vw"
                className="transition duration-500 group-hover:scale-[1.03]"
              />
            </button>
            {images.slice(1, 3).map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIndex(idx + 1)}
                className="group hidden overflow-hidden text-left md:block"
                aria-label={`Open photo ${idx + 2} fullscreen`}
              >
                <OptimizedImage
                  src={img}
                  alt={`${listing.title} photo ${idx + 2}`}
                  aspectClass="h-[210px]"
                  sizes="33vw"
                  className="transition duration-500 group-hover:scale-[1.04]"
                />
              </button>
            ))}
          </div>
        ) : images.length === 2 ? (
          <div className="grid grid-cols-1 gap-2 overflow-hidden rounded-3xl md:grid-cols-2">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group block overflow-hidden text-left"
                aria-label={`Open photo ${idx + 1} fullscreen`}
              >
                <OptimizedImage
                  src={img}
                  alt={`${listing.title} photo ${idx + 1}`}
                  priority={idx === 0}
                  aspectClass="aspect-[4/3] md:h-[380px]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="transition duration-500 group-hover:scale-[1.03]"
                />
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="group block w-full overflow-hidden rounded-3xl text-left"
            aria-label="Open photo fullscreen"
          >
            <OptimizedImage
              src={images[0]}
              alt={listing.title}
              priority
              aspectClass="aspect-[16/9] max-h-[480px] w-full"
              sizes="100vw"
              className="transition duration-500 group-hover:scale-[1.03]"
            />
          </button>
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-xl border border-neutral-900 bg-white/95 px-3.5 py-2 text-xs font-bold text-neutral-900 shadow-md backdrop-blur-xs transition hover:bg-neutral-50"
          >
            <Images className="h-4 w-4" aria-hidden="true" />
            Show all {images.length} photos
          </button>
        )}
      </section>

      <PhotoLightbox
        open={lightboxIndex !== null}
        images={images}
        index={lightboxIndex ?? 0}
        title={listing.title}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div className="space-y-8">
          <section
            data-reveal="up"
            className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6"
          >
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-neutral-900">
                {listing.propertyType} hosted by {listing.host?.name || 'StayNest Host'}
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {listing.maxGuests} guests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <DoorOpen className="h-4 w-4" aria-hidden="true" />
                  {listing.bedrooms} bedroom{listing.bedrooms === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="h-4 w-4" aria-hidden="true" />
                  {listing.beds} bed{listing.beds === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bath className="h-4 w-4" aria-hidden="true" />
                  {listing.bathrooms} bath{listing.bathrooms === 1 ? '' : 's'}
                </span>
              </div>
            </div>
            {listing.host?.avatar ? (
              <img
                src={listing.host.avatar}
                alt={listing.host.name}
                className="h-14 w-14 rounded-full object-cover ring-2 ring-neutral-100"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-900 text-lg font-bold text-white">
                {listing.host?.name?.charAt(0).toUpperCase() || 'H'}
              </div>
            )}
          </section>

          <section data-reveal="up" className="space-y-3 border-b border-neutral-200 pb-6">
            <h2 className="text-lg font-bold text-neutral-900">About this place</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 sm:text-base">
              {listing.description}
            </p>
            {listing.host?.bio && (
              <p className="rounded-xl bg-neutral-50 p-4 text-xs text-neutral-600">
                <strong className="font-semibold text-neutral-900">From your host:</strong>{' '}
                {listing.host.bio}
              </p>
            )}
          </section>

          {listing.amenities?.length > 0 && (
            <section data-reveal="up" className="space-y-4 border-b border-neutral-200 pb-6">
              <h2 className="text-lg font-bold text-neutral-900">What this place offers</h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {listing.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2.5 text-sm text-neutral-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {listing.houseRules?.length > 0 && (
            <section data-reveal="up" className="space-y-3 border-b border-neutral-200 pb-6">
              <h2 className="text-lg font-bold text-neutral-900">House rules</h2>
              <ul className="space-y-2">
                {listing.houseRules.map((rule) => (
                  <li key={rule} className="flex items-center gap-2.5 text-sm text-neutral-700">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <BookingWidget listing={listing} initialBookedRanges={bookedRanges} />
      </div>

      {/* Reviews */}
      <section data-reveal="up" className="border-t border-neutral-200 pt-10">
        <ReviewList
          reviews={reviews}
          summary={reviewSummary}
          onEditReview={(rev) => setEditingReview(rev)}
          onDeleteReview={handleDeleteReview}
          deletingId={deletingReviewId}
        />
      </section>

      <ReviewForm
        open={Boolean(editingReview)}
        initialReview={editingReview}
        booking={{ listing }}
        onClose={() => setEditingReview(null)}
        onSubmitted={(result) => {
          setReviews((prev) =>
            prev.map((item) => (item._id === result.review._id ? result.review : item))
          );
          setReviewSummary(result.summary);
          setListing((prev) =>
            prev
              ? {
                  ...prev,
                  averageRating: result.summary.averageRating,
                  reviewCount: result.summary.reviewCount,
                  ratingBreakdown: result.summary.ratingBreakdown,
                }
              : prev
          );
          showToast('Review updated.', 'success');
        }}
      />

      {/* Location Map */}
      <section data-reveal="up" className="space-y-4 border-t border-neutral-200 pt-10">
        <div>
          <h2 className="text-xl font-bold text-neutral-900">Where you&apos;ll be</h2>
          <p className="text-sm text-neutral-600">
            {listing.address}, {listing.city}
            {listing.state ? `, ${listing.state}` : ''}, {listing.country}
          </p>
        </div>
        <ListingMap listings={[listing]} heightClass="h-[380px]" singleZoom={13} showPopupLink={false} />
      </section>
    </main>
  );
}
