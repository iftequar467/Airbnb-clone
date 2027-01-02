const STORAGE_KEY = 'staynest_recent_listing_ids';
const MAX_RECENT = 6;

export function getRecentListingIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentListing(listingId) {
  if (!listingId || typeof listingId !== 'string') return;
  try {
    const next = [listingId, ...getRecentListingIds().filter((id) => id !== listingId)].slice(
      0,
      MAX_RECENT
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}
