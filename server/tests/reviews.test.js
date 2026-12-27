const request = require('supertest');
const app = require('../src/app');

function futureDate(daysAhead) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

describe('Reviews Aggregation & Wishlists API', () => {
  test('only allows reviewing completed stays and aggregates listing ratings', async () => {
    const hostRes = await request(app).post('/api/auth/register').send({
      name: 'Host Review',
      email: 'hostreview@test.com',
      password: 'Password123',
      role: 'host',
    });
    const guestOneRes = await request(app).post('/api/auth/register').send({
      name: 'Guest One',
      email: 'rev1@test.com',
      password: 'Password123',
      role: 'guest',
    });
    const guestTwoRes = await request(app).post('/api/auth/register').send({
      name: 'Guest Two',
      email: 'rev2@test.com',
      password: 'Password123',
      role: 'guest',
    });

    const hostToken = hostRes.body.data.token;
    const guestOneToken = guestOneRes.body.data.token;
    const guestTwoToken = guestTwoRes.body.data.token;

    const listingRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        title: 'Lakeview Terrace Suite',
        description: 'Quiet stone suite overlooking the lake with morning light and terrace seating.',
        category: 'Lakefront',
        propertyType: 'Apartment',
        pricePerNight: 180,
        maxGuests: 2,
        address: '10 Lake Road',
        city: 'Udaipur',
        country: 'India',
        lat: 24.58,
        lng: 73.68,
        amenities: ['Wi-Fi'],
        images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200'],
      });
    const listingId = listingRes.body.data._id;

    const b1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ listingId, checkIn: futureDate(5), checkOut: futureDate(7), guests: 2 });
    const b2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestTwoToken}`)
      .send({ listingId, checkIn: futureDate(9), checkOut: futureDate(11), guests: 2 });

    // Cannot review before stay is completed
    const tooEarly = await request(app)
      .post(`/api/listings/${listingId}/reviews`)
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ bookingId: b1.body.data._id, rating: 5, comment: 'Trying to review before checkout.' });
    expect(tooEarly.status).toBe(400);

    // Host marks both stays completed
    await request(app)
      .patch(`/api/bookings/${b1.body.data._id}/status`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ status: 'completed' });
    await request(app)
      .patch(`/api/bookings/${b2.body.data._id}/status`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ status: 'completed' });

    const r1 = await request(app)
      .post(`/api/listings/${listingId}/reviews`)
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ bookingId: b1.body.data._id, rating: 5, comment: 'Spotless suite with serene views and great host.' });
    expect(r1.status).toBe(201);

    // Duplicate review blocked with 409
    const dup = await request(app)
      .post(`/api/listings/${listingId}/reviews`)
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ bookingId: b1.body.data._id, rating: 4, comment: 'Trying to submit a duplicate review.' });
    expect(dup.status).toBe(409);

    const r2 = await request(app)
      .post(`/api/listings/${listingId}/reviews`)
      .set('Authorization', `Bearer ${guestTwoToken}`)
      .send({ bookingId: b2.body.data._id, rating: 3, comment: 'Nice location overall though Wi-Fi dipped once.' });
    expect(r2.status).toBe(201);

    // Aggregated average should be (5 + 3) / 2 = 4.0
    const reviewsRes = await request(app).get(`/api/listings/${listingId}/reviews`);
    expect(reviewsRes.status).toBe(200);
    expect(reviewsRes.body.data.summary.reviewCount).toBe(2);
    expect(reviewsRes.body.data.summary.averageRating).toBe(4);

    // Delete review recalculates average back to 5
    await request(app)
      .delete(`/api/reviews/${r2.body.data.review._id}`)
      .set('Authorization', `Bearer ${guestTwoToken}`);
    const afterDelete = await request(app).get(`/api/listings/${listingId}`);
    expect(afterDelete.body.data.reviewCount).toBe(1);
    expect(afterDelete.body.data.averageRating).toBe(5);

    // Wishlist toggle
    const wishAdd = await request(app)
      .post(`/api/wishlists/${listingId}`)
      .set('Authorization', `Bearer ${guestOneToken}`);
    expect(wishAdd.status).toBe(200);
    expect(wishAdd.body.data.saved).toBe(true);

    const wishList = await request(app)
      .get('/api/wishlists')
      .set('Authorization', `Bearer ${guestOneToken}`);
    expect(wishList.body.data).toHaveLength(1);
  });
});
