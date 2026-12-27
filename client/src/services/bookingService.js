import api from './api';

export const bookingService = {
  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    return data.data;
  },
  async getMyBookings() {
    const { data } = await api.get('/bookings/mine');
    return data.data;
  },
  async getHostBookings() {
    const { data } = await api.get('/bookings/host');
    return data;
  },
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data.data;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/bookings/${id}/status`, { status });
    return data.data;
  },
};
