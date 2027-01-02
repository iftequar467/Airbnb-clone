import { useEffect, useMemo, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import StarRating from './StarRating';
import { formatINR } from '../utils/currency';

const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function FitBoundsToListings({ listings, singleZoom = 12, skipAutoFit = false }) {
  const map = useMap();

  useEffect(() => {
    if (skipAutoFit) return;
    const valid = listings.filter(
      (item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)
    );
    if (valid.length === 0) return;

    if (valid.length === 1) {
      map.setView([valid[0].lat, valid[0].lng], singleZoom, { animate: false });
      return;
    }

    const bounds = L.latLngBounds(valid.map((item) => [item.lat, item.lng]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
  }, [listings, map, singleZoom, skipAutoFit]);

  return null;
}

function BoundsWatcher({ onBoundsChange }) {
  const interactedRef = useRef(false);
  const map = useMapEvents({
    dragstart() {
      interactedRef.current = true;
    },
    zoomstart() {
      interactedRef.current = true;
    },
    moveend() {
      if (!interactedRef.current) return;
      const b = map.getBounds();
      const sw = b.getSouthWest();
      const ne = b.getNorthEast();
      const formatted = [sw.lat, sw.lng, ne.lat, ne.lng].map((n) => n.toFixed(4)).join(',');
      onBoundsChange(formatted);
    },
  });
  return null;
}

function createPriceIcon(price, isActive) {
  return L.divIcon({
    className: 'staynest-price-marker',
    html: `<span class="staynest-price-pill${isActive ? ' is-active' : ''}">${formatINR(price)}</span>`,
    iconSize: [72, 28],
    iconAnchor: [36, 14],
  });
}

export default function ListingMap({
  listings = [],
  activeListingId = null,
  heightClass = 'h-[520px]',
  singleZoom = 12,
  showPopupLink = true,
  activeBounds = '',
  onSearchBounds,
  onClearBounds,
}) {
  const [pendingBounds, setPendingBounds] = useState('');

  const center = useMemo(() => {
    const first = listings.find((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
    return first ? [first.lat, first.lng] : [20.5937, 78.9629];
  }, [listings]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-neutral-200 ${heightClass}`}>
      {onSearchBounds && (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] flex justify-center gap-2 px-3">
          {pendingBounds && pendingBounds !== activeBounds && (
            <button
              type="button"
              onClick={() => {
                onSearchBounds(pendingBounds);
                setPendingBounds('');
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-neutral-800 animate-fade-in"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Search this area
            </button>
          )}
          {activeBounds && onClearBounds && (
            <button
              type="button"
              onClick={() => {
                setPendingBounds('');
                onClearBounds();
              }}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 shadow-md transition hover:border-neutral-900 animate-fade-in"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear area
            </button>
          )}
        </div>
      )}

      <MapContainer
        center={center}
        zoom={listings.length === 1 ? singleZoom : 3}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <FitBoundsToListings
          listings={listings}
          singleZoom={singleZoom}
          skipAutoFit={Boolean(activeBounds)}
        />
        {onSearchBounds && <BoundsWatcher onBoundsChange={setPendingBounds} />}

        {listings
          .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng))
          .map((listing) => (
            <Marker
              key={listing._id}
              position={[listing.lat, listing.lng]}
              icon={createPriceIcon(listing.pricePerNight, activeListingId === listing._id)}
              zIndexOffset={activeListingId === listing._id ? 500 : 0}
            >
              <Popup>
                <div className="overflow-hidden bg-white">
                  {listing.images?.[0] && (
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="block h-32 w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="space-y-1 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-neutral-900">
                        {listing.city}, {listing.country}
                      </span>
                      <StarRating rating={listing.averageRating} count={listing.reviewCount} />
                    </div>
                    <p className="truncate text-xs text-neutral-600">{listing.title}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-neutral-900">
                        {formatINR(listing.pricePerNight)}{' '}
                        <span className="font-normal text-neutral-500">/ night</span>
                      </span>
                      {showPopupLink && (
                        <Link
                          to={`/listings/${listing._id}`}
                          className="text-xs font-semibold text-brand hover:underline"
                        >
                          View stay
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
