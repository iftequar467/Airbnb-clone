import api from './api';

export const reviewService = {
  async getListingReviews(listingId, page = 1) {
    const { data } = await api.get(`/listings/${listingId}/reviews`, { params: { page } });
    return data;
  },
  async createReview(listingId, payload) {
    const { data } = await api.post(`/listings/${listingId}/reviews`, payload);
    return data.data;
  },
  async updateReview(reviewId, payload) {
    const { data } = await api.patch(`/reviews/${reviewId}`, payload);
    return data.data;
  },
  async deleteReview(reviewId) {
    const { data } = await api.delete(`/reviews/${reviewId}`);
    return data.data;
  },
};
