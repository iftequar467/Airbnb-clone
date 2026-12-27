import api from './api';
import { fetchWithCache, invalidateCachePrefix } from '../utils/apiCache';

export const bookingService = {
  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    invalidateCachePrefix('availability:');
    invalidateCachePrefix('bookings:');
    invalidateCachePrefix('host:');
    invalidateCachePrefix('listings:');
    return data.data;
  },
  async getMyBookings(options = {}) {
    return fetchWithCache(
      'bookings:mine',
      async () => {
        const { data } = await api.get('/bookings/mine');
        return data.data;
      },
      { ttlMs: 15000, force: options.force }
    );
  },
  async getHostBookings(options = {}) {
    return fetchWithCache(
      'host:bookings',
      async () => {
        const { data } = await api.get('/bookings/host');
        return data;
      },
      { ttlMs: 15000, force: options.force }
    );
  },
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data.data;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/bookings/${id}/status`, { status });
    invalidateCachePrefix('availability:');
    invalidateCachePrefix('bookings:');
    invalidateCachePrefix('host:');
    return data.data;
  },
};
