import api from './api';

export const wishlistService = {
  async getWishlist() {
    const { data } = await api.get('/wishlists');
    return data.data;
  },
  async toggleWishlist(listingId) {
    const { data } = await api.post(`/wishlists/${listingId}`);
    return data.data;
  },
  async removeFromWishlist(listingId) {
    const { data } = await api.delete(`/wishlists/${listingId}`);
    return data.data;
  },
};
