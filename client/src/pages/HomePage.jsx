import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  Map as MapIcon,
  List as ListIcon,
  Sparkles,
  ArrowUpRight,
  Star,
  MapPin,
} from 'lucide-react';
import { listingService } from '../services/listingService';
import { getApiErrorMessage } from '../services/api';
import { getRecentListingIds } from '../utils/recentlyViewed';
import { runViewTransition } from '../utils/viewTransition';
import { formatINR } from '../utils/currency';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import SearchBar from '../components/SearchBar';
import CategoryBar from '../components/CategoryBar';
import FilterBar from '../components/FilterBar';
import ListingCard from '../components/ListingCard';
import ListingCarousel from '../components/ListingCarousel';
import ListingSkeleton from '../components/ListingSkeleton';
import OptimizedImage from '../components/OptimizedImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

const ListingMap = lazy(() => import('../components/ListingMap'));

const DEFAULT_FILTERS = {
  minPrice: '',
  maxPrice: '',
  propertyType: 'All',
  bedrooms: '',
  amenities: [],
  sort: 'rating_desc',
};

const DEFAULT_SEARCH = {
  q: '',
  checkIn: '',
  checkOut: '',
  guests: '',
};

export default function HomePage() {
  useDocumentTitle('Discover Unique Stays');

  const [search, setSearch] = useState(DEFAULT_SEARCH);
  const [appliedSearch, setAppliedSearch] = useState(DEFAULT_SEARCH);
  const [category, setCategory] = useState('All');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mapBounds, setMapBounds] = useState('');
  const [activeListingId, setActiveListingId] = useState(null);
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedQuery = useDebounce(search.q, 350);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.minPrice) count += 1;
    if (filters.maxPrice) count += 1;
    if (filters.propertyType !== 'All') count += 1;
    if (filters.bedrooms) count += 1;
    if (filters.amenities.length > 0) count += filters.amenities.length;
    if (filters.sort !== 'rating_desc') count += 1;
    return count;
  }, [filters]);

  const hasActiveSearch =
    Boolean(
      debouncedQuery.trim() ||
        appliedSearch.checkIn ||
        appliedSearch.checkOut ||
        appliedSearch.guests ||
        mapBounds
    ) ||
    category !== 'All' ||
    activeFilterCount > 0;

  const isCarouselHome = !hasActiveSearch && !showMap && page === 1;

  const effectiveParams = useMemo(
    () => ({
      q: debouncedQuery.trim(),
      checkIn: appliedSearch.checkIn,
      checkOut: appliedSearch.checkOut,
      guests: appliedSearch.guests,
      category: category === 'All' ? '' : category,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      propertyType: filters.propertyType === 'All' ? '' : filters.propertyType,
      bedrooms: filters.bedrooms,
      amenities: filters.amenities.join(','),
      bounds: showMap ? mapBounds : '',
      sort: filters.sort,
      page,
      limit: isCarouselHome || showMap ? 30 : 12,
    }),
    [debouncedQuery, appliedSearch, category, filters, mapBounds, page, isCarouselHome, showMap]
  );

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listingService.getListings(effectiveParams);
      setListings(response.data || []);
      setMeta(response.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load stays right now.'));
    } finally {
      setLoading(false);
    }
  }, [effectiveParams]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const curatedRows = useMemo(() => {
    const byId = new Map(listings.map((item) => [item._id, item]));
    const recentlyViewed = getRecentListingIds()
      .map((id) => byId.get(id))
      .filter(Boolean);
    const indiaHomes = listings.filter(
      (item) => item.country?.toLowerCase() === 'india'
    );
    const globalHomes = listings.filter(
      (item) => item.country?.toLowerCase() !== 'india'
    );
    const coastalAndCabins = listings.filter((item) =>
      ['Beachfront', 'Cabins', 'Mountain', 'Tropical', 'Lakefront'].includes(item.category)
    );
    const cities = Array.from(new Set(listings.map((item) => item.city).filter(Boolean))).slice(0, 6);
    const rated = listings.filter((item) => item.reviewCount > 0 && item.averageRating > 0);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, item) => sum + item.averageRating, 0) / rated.length).toFixed(2)
        : null;
    const countryCount = new Set(listings.map((item) => item.country).filter(Boolean)).size;
    const heroShowcase = listings.slice(0, 3);
    const spotlight = listings.length >= 8 ? listings.slice(3, 8) : listings.slice(0, 5);
    return {
      recentlyViewed,
      indiaHomes,
      globalHomes,
      coastalAndCabins,
      heroShowcase,
      spotlight,
      cities,
      avgRating,
      countryCount,
    };
  }, [listings]);

  const handleCityQuickJump = (city) => {
    runViewTransition(() => {
      setSearch((prev) => ({ ...prev, q: city }));
      setAppliedSearch((prev) => ({ ...prev, q: city }));
      setCategory('All');
      setPage(1);
    });
  };

  const handleClearAll = () => {
    runViewTransition(() => {
      setSearch(DEFAULT_SEARCH);
      setAppliedSearch(DEFAULT_SEARCH);
      setCategory('All');
      setFilters(DEFAULT_FILTERS);
      setMapBounds('');
      setPage(1);
    });
  };

  const [heroMain, heroTopRight, heroBottomRight] = curatedRows.heroShowcase;

  return (
    <>
      <main id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 pt-5 pb-24 sm:px-6 lg:px-8">
        <div className="animate-page-enter space-y-8">
          {/* Asymmetric Editorial Hero Stage */}
          <section className="hero-stage relative overflow-hidden rounded-[32px] border border-[#ebe4d8] p-5 shadow-[0_18px_50px_rgba(18,18,21,0.05)] sm:p-8 lg:p-10">
            <div
              aria-hidden="true"
              className="hero-orb-a parallax-soft pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#ff385c]/14 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="hero-orb-b parallax-soft pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#ffd7a3]/30 blur-3xl"
            />

            <div className="relative space-y-7">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
                {/* Left editorial copy */}
                <div className="space-y-5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#e7dccb] bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-800 shadow-xs backdrop-blur-sm">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
                    </span>
                    Handpicked sanctuaries
                  </span>

                  <h1 className="text-[clamp(2.1rem,1.45rem+2.5vw,3.65rem)] leading-[1.05] font-extrabold tracking-[-0.035em] text-neutral-900">
                    Find your next{' '}
                    <span className="font-display hero-accent-text italic font-semibold tracking-[-0.02em]">
                      unforgettable
                    </span>{' '}
                    stay
                  </h1>

                  <p className="max-w-xl text-balance text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Architectural villas, sunlit lofts, and alpine cabins across India and beyond — complete with live calendars and conflict-free booking.
                  </p>

                  {!loading && meta.total > 0 && (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-neutral-600 sm:text-sm">
                      <span>
                        <strong className="font-extrabold text-neutral-900">{meta.total}</strong>{' '}
                        curated stays
                      </span>
                      <span className="h-3.5 w-px bg-neutral-300" aria-hidden="true" />
                      <span>
                        <strong className="font-extrabold text-neutral-900">
                          {curatedRows.countryCount}
                        </strong>{' '}
                        {curatedRows.countryCount === 1 ? 'country' : 'countries'}
                      </span>
                      {curatedRows.avgRating && (
                        <>
                          <span className="h-3.5 w-px bg-neutral-300" aria-hidden="true" />
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-[#d99b52] text-[#d99b52]" aria-hidden="true" />
                            <strong className="font-extrabold text-neutral-900">
                              {curatedRows.avgRating}
                            </strong>{' '}
                            guest rating
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  {isCarouselHome && curatedRows.cities.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        Trending
                      </span>
                      {curatedRows.cities.map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => handleCityQuickJump(city)}
                          className="rounded-full border border-neutral-200/80 bg-white/85 px-3 py-1 text-xs font-semibold text-neutral-700 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right live-data Bento showcase mosaic (hidden while filtered to keep results prominent) */}
                {isCarouselHome && (
                  <div className="hidden grid-cols-[1.2fr_0.9fr] gap-3 lg:grid">
                    {loading || !heroMain ? (
                      <>
                        <div className="skeleton h-[310px] rounded-[24px]" />
                        <div className="grid gap-3">
                          <div className="skeleton h-[149px] rounded-[22px]" />
                          <div className="skeleton h-[149px] rounded-[22px]" />
                        </div>
                      </>
                    ) : (
                      <>
                        <Link
                          to={`/listings/${heroMain._id}`}
                          className="card-sheen group relative h-[310px] overflow-hidden rounded-[24px] shadow-[0_18px_40px_rgba(18,18,21,0.14)]"
                        >
                          <OptimizedImage
                            src={heroMain.images?.[0]}
                            alt={`${heroMain.title} in ${heroMain.city}`}
                            priority
                            aspectClass="h-full w-full"
                            className="ken-burns-slow h-full w-full transition duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                          <span className="animate-float-gentle absolute top-3.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-neutral-900 shadow-sm backdrop-blur-sm">
                            <Sparkles className="h-3 w-3 text-[#d99b52]" aria-hidden="true" />
                            Featured
                          </span>
                          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">{heroMain.city}, {heroMain.country}</p>
                              <p className="truncate text-xs text-white/80">{heroMain.title}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-neutral-900">
                              {formatINR(heroMain.pricePerNight)}
                            </span>
                          </div>
                        </Link>

                        <div className="grid gap-3">
                          {[heroTopRight, heroBottomRight].filter(Boolean).map((item) => (
                            <Link
                              key={item._id}
                              to={`/listings/${item._id}`}
                              className="card-sheen group relative h-[149px] overflow-hidden rounded-[22px] shadow-[0_12px_28px_rgba(18,18,21,0.12)]"
                            >
                              <OptimizedImage
                                src={item.images?.[0]}
                                alt={`${item.title} in ${item.city}`}
                                aspectClass="h-full w-full"
                                className="h-full w-full transition duration-500 group-hover:scale-108"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                              <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2 text-white">
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold">{item.city}</p>
                                  <p className="text-[11px] font-semibold text-white/85">
                                    {formatINR(item.pricePerNight)} / night
                                  </p>
                                </div>
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-neutral-900 transition group-hover:bg-brand group-hover:text-white">
                                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Elevated glass search dock */}
              <SearchBar
                values={search}
                onChange={(patch) => setSearch((prev) => ({ ...prev, ...patch }))}
                onSubmit={() => {
                  setAppliedSearch(search);
                  setPage(1);
                }}
                onClear={handleClearAll}
                hasActiveSearch={hasActiveSearch}
              />
            </div>
          </section>

          <CategoryBar
            selectedCategory={category}
            onSelectCategory={(nextCat) => {
              runViewTransition(() => {
                setCategory(nextCat);
                setPage(1);
              });
            }}
            activeFilterCount={activeFilterCount}
            onOpenFilters={() => setFiltersOpen(true)}
          />

          <section aria-label="Search results" className="space-y-12">
            {error ? (
              <ErrorState
                title="Could not load stays"
                message={error}
                onRetry={fetchListings}
              />
            ) : loading ? (
              <ListingSkeleton count={8} />
            ) : listings.length === 0 ? (
              <EmptyState
                title="No results found"
                description="No properties match your current dates, destination, or filter settings. Try clearing some filters to explore more stays."
                actionLabel="Clear all filters"
                onAction={handleClearAll}
              />
            ) : showMap ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="order-2 space-y-4 lg:order-1">
                  <p aria-live="polite" className="text-sm text-neutral-600">
                    <strong className="font-bold text-neutral-900">{meta.total}</strong>{' '}
                    {meta.total === 1 ? 'stay' : 'stays'} on map
                  </p>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {listings.map((listing, idx) => (
                      <div
                        key={listing._id}
                        className="stagger-card"
                        style={{ '--stagger-i': idx }}
                      >
                        <ListingCard
                          listing={listing}
                          priority={idx < 2}
                          onHover={setActiveListingId}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start">
                  <Suspense
                    fallback={
                      <div className="h-[360px] w-full rounded-2xl skeleton lg:h-[calc(100dvh-8.5rem)]" />
                    }
                  >
                    <ListingMap
                      listings={listings}
                      activeListingId={activeListingId}
                      heightClass="h-[360px] lg:h-[calc(100dvh-8.5rem)]"
                      activeBounds={mapBounds}
                      onSearchBounds={(nextBounds) => {
                        setMapBounds(nextBounds);
                        setPage(1);
                      }}
                      onClearBounds={() => {
                        setMapBounds('');
                        setPage(1);
                      }}
                    />
                  </Suspense>
                </div>
              </div>
            ) : isCarouselHome ? (
              <div className="space-y-14">
                {curatedRows.recentlyViewed.length > 0 && (
                  <ListingCarousel
                    title="Recently viewed"
                    subtitle="Pick up right where you left off"
                    listings={curatedRows.recentlyViewed}
                    priorityFirst
                  />
                )}

                {/* Magazine Bento Editor's Spotlight (balanced 4x2 mosaic for 5 distinct stays) */}
                {curatedRows.spotlight.length >= 5 && (
                  <section
                    data-reveal="up"
                    className="editorial-spotlight space-y-6 rounded-[32px] border border-[#e9e1d5] p-5 sm:p-8"
                  >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9b6b32]">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          Editor&apos;s spotlight
                        </span>
                        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                          Stays with{' '}
                          <span className="font-display italic font-semibold text-[#c81e56]">
                            extraordinary
                          </span>{' '}
                          character
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMap(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800"
                      >
                        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Explore on map
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
                      {curatedRows.spotlight.slice(0, 5).map((item, idx) => {
                        const isLead = idx === 0;
                        return (
                          <Link
                            key={item._id}
                            to={`/listings/${item._id}`}
                            className={`card-sheen scroll-reveal-card group relative overflow-hidden rounded-[24px] shadow-[0_12px_30px_rgba(18,18,21,0.1)] ${
                              isLead
                                ? 'h-[300px] sm:col-span-2 lg:col-span-2 lg:row-span-2 lg:h-full lg:min-h-[388px]'
                                : 'h-[190px] lg:h-[186px]'
                            }`}
                          >
                            <OptimizedImage
                              src={item.images?.[0]}
                              alt={`${item.title} in ${item.city}`}
                              priority={isLead}
                              aspectClass="h-full w-full"
                              className="h-full w-full transition duration-700 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-106"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                            <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-neutral-900 backdrop-blur-sm">
                              {item.category}
                            </span>
                            <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white">
                              <div className="min-w-0">
                                <p className={`truncate font-bold ${isLead ? 'text-lg' : 'text-sm'}`}>
                                  {item.city}, {item.country}
                                </p>
                                <p className={`truncate text-white/80 ${isLead ? 'text-sm' : 'text-xs'}`}>
                                  {item.title}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-0.5">
                                {item.averageRating > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                                    <Star className="h-3 w-3 fill-[#ffe6b8] text-[#ffe6b8]" aria-hidden="true" />
                                    {item.averageRating.toFixed(1)}
                                  </span>
                                )}
                                <span className="text-xs font-extrabold text-white">
                                  {formatINR(item.pricePerNight)}
                                  <span className="font-normal text-white/75">/nt</span>
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                )}

                <ListingCarousel
                  title="Popular homes in India"
                  subtitle="Sunlit villas, pine cabins, and heritage retreats loved by travelers"
                  listings={curatedRows.indiaHomes}
                  priorityFirst={curatedRows.recentlyViewed.length === 0}
                  onExploreAll={() => {
                    runViewTransition(() => {
                      setSearch((prev) => ({ ...prev, q: 'India' }));
                      setAppliedSearch((prev) => ({ ...prev, q: 'India' }));
                    });
                  }}
                />

                <ListingCarousel
                  title="Top-rated stays around the world"
                  subtitle="Handpicked architecture and scenic escapes across Europe and Asia"
                  listings={curatedRows.globalHomes}
                />

                <ListingCarousel
                  title="Coastal & mountain escapes"
                  subtitle="Beachfront sanctuaries, alpine chalets, and tropical hideaways"
                  listings={curatedRows.coastalAndCabins}
                  onExploreAll={() => setCategory('Beachfront')}
                />

                <section
                  data-reveal="up"
                  className="space-y-6 border-t border-neutral-200/80 pt-10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                        Explore all {meta.total} stays
                      </h2>
                      <p className="text-sm text-neutral-500">
                        Live pricing in INR and real-time booking availability
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMap(true)}
                      className="text-sm font-semibold text-neutral-800 underline underline-offset-4 transition hover:text-brand"
                    >
                      Open interactive map
                    </button>
                  </div>
                  <div className="listings-grid">
                    {listings.map((listing, idx) => (
                      <div
                        key={listing._id}
                        data-reveal="up"
                        style={{ '--reveal-delay': `${Math.min(idx % 4, 4) * 55}ms` }}
                      >
                        <ListingCard listing={listing} />
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-600">
                  <p aria-live="polite">
                    <strong className="font-bold text-neutral-900">{meta.total}</strong>{' '}
                    {meta.total === 1 ? 'stay' : 'stays'} available
                    {category !== 'All' ? ` in ${category}` : ''}
                    {appliedSearch.checkIn && appliedSearch.checkOut
                      ? ` · ${appliedSearch.checkIn} to ${appliedSearch.checkOut}`
                      : ''}
                  </p>
                  {hasActiveSearch && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-xs font-semibold text-neutral-900 underline underline-offset-4 hover:text-brand"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>

                <div className="listings-grid">
                  {listings.map((listing, idx) => (
                    <div
                      key={listing._id}
                      className="stagger-card"
                      style={{ '--stagger-i': idx }}
                    >
                      <ListingCard listing={listing} priority={idx < 4} />
                    </div>
                  ))}
                </div>

                {meta.totalPages > 1 && (
                  <nav aria-label="Pagination" className="flex items-center justify-center gap-3 pt-4">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-sm font-medium text-neutral-600">
                      Page <strong className="text-neutral-900">{meta.page}</strong> of{' '}
                      {meta.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Floating bottom-center Show map / Show list pill (kept outside transformed container!) */}
      {!error && !loading && listings.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center">
          <button
            type="button"
            onClick={() => {
              runViewTransition(() => {
                setShowMap((prev) => {
                  const next = !prev;
                  if (!next) setMapBounds('');
                  return next;
                });
                setPage(1);
              });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-pressed={showMap}
            className="floating-map-pill pointer-events-auto inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-bold text-white hover:bg-neutral-800"
          >
            {showMap ? (
              <>
                <span>Show list</span>
                <ListIcon className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Show map</span>
                <MapIcon className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}

      <FilterBar
        open={filtersOpen}
        filters={filters}
        onClose={() => setFiltersOpen(false)}
        onApply={(nextFilters) => {
          setFilters(nextFilters);
          setPage(1);
        }}
      />
    </>
  );
}
