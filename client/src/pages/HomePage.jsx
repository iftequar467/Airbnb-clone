import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Map as MapIcon, List as ListIcon } from 'lucide-react';
import { listingService } from '../services/listingService';
import { getApiErrorMessage } from '../services/api';
import { getRecentListingIds } from '../utils/recentlyViewed';
import { runViewTransition } from '../utils/viewTransition';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import SearchBar from '../components/SearchBar';
import CategoryBar from '../components/CategoryBar';
import FilterBar from '../components/FilterBar';
import ListingCard from '../components/ListingCard';
import ListingCarousel from '../components/ListingCarousel';
import ListingSkeleton from '../components/ListingSkeleton';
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
    return { recentlyViewed, indiaHomes, globalHomes, coastalAndCabins };
  }, [listings]);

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

  return (
    <>
    <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 pt-6 pb-24 sm:px-6 lg:px-8">
      <div className="animate-page-enter space-y-6">
      {/* Hero + Search band */}
      <section className="space-y-4">
        <div className="text-center">
          <h1 className="text-[clamp(1.7rem,1.2rem+1.8vw,2.6rem)] font-extrabold tracking-tight text-neutral-900">
            Find your next unforgettable stay
          </h1>
          <p className="mx-auto mt-1.5 max-w-2xl text-balance text-sm text-neutral-600 sm:text-base">
            Curated homes, cabins, and villas across India and worldwide with live availability.
          </p>
        </div>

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

      <section aria-label="Search results" className="space-y-10">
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
          <div className="space-y-12">
            {curatedRows.recentlyViewed.length > 0 && (
              <ListingCarousel
                title="Recently viewed"
                subtitle="Pick up right where you left off"
                listings={curatedRows.recentlyViewed}
                priorityFirst
              />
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

            <section className="space-y-5 border-t border-neutral-100 pt-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                  Explore all {meta.total} stays
                </h2>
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
                    className="stagger-card"
                    style={{ '--stagger-i': idx }}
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

      {/* Signature Airbnb floating bottom-center Show map / Show list pill (outside transformed container!) */}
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
