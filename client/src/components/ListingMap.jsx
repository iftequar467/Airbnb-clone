import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import StarRating from './StarRating';
import { formatINR } from '../utils/currency';

const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function FitBoundsToListings({ listings, singleZoom = 12 }) {
  const map = useMap();

  useEffect(() => {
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
  }, [listings, map, singleZoom]);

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
}) {
  const center = useMemo(() => {
    const first = listings.find((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
    return first ? [first.lat, first.lng] : [20.5937, 78.9629];
  }, [listings]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-neutral-200 ${heightClass}`}>
      <MapContainer
        center={center}
        zoom={listings.length === 1 ? singleZoom : 3}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <FitBoundsToListings listings={listings} singleZoom={singleZoom} />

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
                        {formatINR(listing.pricePerNight)} <span className="font-normal text-neutral-500">/ night</span>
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
