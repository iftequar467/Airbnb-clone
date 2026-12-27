import api from './api';

export const listingService = {
  async getMeta() {
    const { data } = await api.get('/listings/meta');
    return data.data;
  },
  async getListings(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/listings', { params: cleanParams });
    return data;
  },
  async getListingById(id) {
    const { data } = await api.get(`/listings/${id}`);
    return data.data;
  },
  async getAvailability(id) {
    const { data } = await api.get(`/listings/${id}/availability`);
    return data.data;
  },
  async getMyListings() {
    const { data } = await api.get('/listings/mine');
    return data.data;
  },
  async createListing(payload) {
    const { data } = await api.post('/listings', payload);
    return data.data;
  },
  async updateListing(id, payload) {
    const { data } = await api.patch(`/listings/${id}`, payload);
    return data.data;
  },
  async deleteListing(id) {
    const { data } = await api.delete(`/listings/${id}`);
    return data.data;
  },
};
