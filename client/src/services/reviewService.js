import api from './api';
import { fetchWithCache, invalidateCachePrefix } from '../utils/apiCache';

export const reviewService = {
  async getListingReviews(listingId, page = 1, options = {}) {
    return fetchWithCache(
      `reviews:${listingId}:${page}`,
      async () => {
        const { data } = await api.get(`/listings/${listingId}/reviews`, { params: { page } });
        return data;
      },
      { ttlMs: 45000, force: options.force }
    );
  },
  async createReview(listingId, payload) {
    const { data } = await api.post(`/listings/${listingId}/reviews`, payload);
    invalidateCachePrefix(`reviews:${listingId}`);
    invalidateCachePrefix(`listing:${listingId}`);
    invalidateCachePrefix('listings:');
    invalidateCachePrefix('bookings:mine');
    return data.data;
  },
  async updateReview(reviewId, payload) {
    const { data } = await api.patch(`/reviews/${reviewId}`, payload);
    invalidateCachePrefix('reviews:');
    invalidateCachePrefix('listing:');
    invalidateCachePrefix('listings:');
    return data.data;
  },
  async deleteReview(reviewId) {
    const { data } = await api.delete(`/reviews/${reviewId}`);
    invalidateCachePrefix('reviews:');
    invalidateCachePrefix('listing:');
    invalidateCachePrefix('listings:');
    return data.data;
  },
};
