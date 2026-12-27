import api from './api';
import { fetchWithCache, invalidateCachePrefix } from '../utils/apiCache';

function serializeParams(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params)
      .filter(([, value]) => value !== '' && value !== null && value !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
  );
  return { clean, key: `listings:${JSON.stringify(clean)}` };
}

export const listingService = {
  async getMeta() {
    return fetchWithCache(
      'listings:meta',
      async () => {
        const { data } = await api.get('/listings/meta');
        return data.data;
      },
      { ttlMs: 30 * 60 * 1000 }
    );
  },
  async getListings(params = {}, options = {}) {
    const { clean, key } = serializeParams(params);
    const hasDates = Boolean(clean.checkIn || clean.checkOut);
    return fetchWithCache(
      key,
      async () => {
        const { data } = await api.get('/listings', { params: clean });
        return data;
      },
      { ttlMs: hasDates ? 15000 : 60000, force: options.force }
    );
  },
  async getListingById(id, options = {}) {
    return fetchWithCache(
      `listing:${id}`,
      async () => {
        const { data } = await api.get(`/listings/${id}`);
        return data.data;
      },
      { ttlMs: 60000, force: options.force }
    );
  },
  async getAvailability(id, options = {}) {
    return fetchWithCache(
      `availability:${id}`,
      async () => {
        const { data } = await api.get(`/listings/${id}/availability`);
        return data.data;
      },
      { ttlMs: 15000, force: options.force }
    );
  },
  async getMyListings(options = {}) {
    return fetchWithCache(
      'host:listings',
      async () => {
        const { data } = await api.get('/listings/mine');
        return data.data;
      },
      { ttlMs: 20000, force: options.force }
    );
  },
  async createListing(payload) {
    const { data } = await api.post('/listings', payload);
    invalidateCachePrefix('listings:');
    invalidateCachePrefix('host:');
    return data.data;
  },
  async updateListing(id, payload) {
    const { data } = await api.patch(`/listings/${id}`, payload);
    invalidateCachePrefix('listings:');
    invalidateCachePrefix(`listing:${id}`);
    invalidateCachePrefix('host:');
    return data.data;
  },
  async deleteListing(id) {
    const { data } = await api.delete(`/listings/${id}`);
    invalidateCachePrefix('listings:');
    invalidateCachePrefix(`listing:${id}`);
    invalidateCachePrefix(`availability:${id}`);
    invalidateCachePrefix('host:');
    return data.data;
  },
};
