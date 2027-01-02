import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import ListingCard from './ListingCard';

export default function ListingCarousel({
  title,
  subtitle,
  listings = [],
  onExploreAll,
  priorityFirst = false,
  onHover,
}) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncControls = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncControls();
    window.addEventListener('resize', syncControls);
    return () => window.removeEventListener('resize', syncControls);
  }, [syncControls, listings.length]);

  const scrollByStep = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(280, Math.round(track.clientWidth * 0.8));
    track.scrollBy({ left: direction * distance });
  };

  if (listings.length === 0) return null;

  return (
    <section
      data-reveal="up"
      aria-roledescription="carousel"
      aria-label={title}
      className="space-y-4"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          {onExploreAll ? (
            <button
              type="button"
              onClick={onExploreAll}
              className="group inline-flex items-center gap-1.5 text-left text-xl font-bold tracking-tight text-neutral-900 transition hover:text-neutral-700"
            >
              <span>{title}</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 transition group-hover:translate-x-0.5 group-hover:bg-neutral-200">
                <ArrowRight className="h-3.5 w-3.5 text-neutral-800" aria-hidden="true" />
              </span>
            </button>
          ) : (
            <h2 className="text-xl font-bold tracking-tight text-neutral-900">{title}</h2>
          )}
          {subtitle && <p className="mt-0.5 text-xs text-neutral-500 sm:text-sm">{subtitle}</p>}
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => scrollByStep(-1)}
            aria-label={`Scroll ${title} left`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 transition hover:border-neutral-900 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => scrollByStep(1)}
            aria-label={`Scroll ${title} right`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 transition hover:border-neutral-900 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={syncControls}
        className="carousel-track no-scrollbar"
        role="group"
        aria-label={`${title} slides`}
      >
        {listings.map((listing, idx) => (
          <div
            key={listing._id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${listings.length}`}
            className="carousel-slide stagger-card"
            style={{ '--stagger-i': idx }}
          >
            <ListingCard
              listing={listing}
              priority={priorityFirst && idx < 4}
              onHover={onHover}
              compact
            />
          </div>
        ))}
      </div>
    </section>
  );
}
