const request = require('supertest');
const app = require('../src/app');

function futureDate(daysAhead) {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

async function setupHostListingAndGuests() {
  const hostRes = await request(app).post('/api/auth/register').send({
    name: 'Host One',
    email: 'host1@test.com',
    password: 'Password123',
    role: 'host',
  });
  const guestOneRes = await request(app).post('/api/auth/register').send({
    name: 'Guest One',
    email: 'guest1@test.com',
    password: 'Password123',
    role: 'guest',
  });
  const guestTwoRes = await request(app).post('/api/auth/register').send({
    name: 'Guest Two',
    email: 'guest2@test.com',
    password: 'Password123',
    role: 'guest',
  });

  const listingRes = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${hostRes.body.data.token}`)
    .send({
      title: 'Pine Ridge Timber Cabin',
      description: 'Peaceful timber cabin with mountain views, stove fireplace, and sunrise porch.',
      category: 'Cabins',
      propertyType: 'Cabin',
      pricePerNight: 150,
      cleaningFee: 30,
      maxGuests: 3,
      bedrooms: 1,
      beds: 2,
      bathrooms: 1,
      address: '45 Pine Ridge',
      city: 'Manali',
      country: 'India',
      lat: 32.25,
      lng: 77.18,
      amenities: ['Wi-Fi', 'Fireplace'],
      images: ['https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=1200'],
    });

  return {
    hostToken: hostRes.body.data.token,
    guestOneToken: guestOneRes.body.data.token,
    guestTwoToken: guestTwoRes.body.data.token,
    listingId: listingRes.body.data._id,
  };
}

describe('Bookings API & Overlap Prevention', () => {
  test('computes totals server-side and rejects overlapping dates with 409', async () => {
    const { hostToken, guestOneToken, guestTwoToken, listingId } = await setupHostListingAndGuests();

    // Host cannot book own listing
    const selfBook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        listingId,
        checkIn: futureDate(5),
        checkOut: futureDate(8),
        guests: 2,
      });
    expect(selfBook.status).toBe(403);

    // Valid booking (3 nights: 3 * 150 = 450, cleaning = 30, service = 54, total = 534)
    const first = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({
        listingId,
        checkIn: futureDate(10),
        checkOut: futureDate(13),
        guests: 2,
      });
    expect(first.status).toBe(201);
    expect(first.body.data.nights).toBe(3);
    expect(first.body.data.totalPrice).toBe(534);

    // Overlapping request returns 409
    const overlap = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestTwoToken}`)
      .send({
        listingId,
        checkIn: futureDate(12),
        checkOut: futureDate(15),
        guests: 1,
      });
    expect(overlap.status).toBe(409);

    // Adjacent checkout-equals-checkin is allowed
    const adjacent = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestTwoToken}`)
      .send({
        listingId,
        checkIn: futureDate(13),
        checkOut: futureDate(16),
        guests: 2,
      });
    expect(adjacent.status).toBe(201);

    // Search filters exclude listings unavailable during booked dates
    const unavailableSearch = await request(app).get(
      `/api/listings?checkIn=${futureDate(10)}&checkOut=${futureDate(12)}`
    );
    expect(unavailableSearch.status).toBe(200);
    expect(unavailableSearch.body.data).toHaveLength(0);

    // Guest two cannot view guest one's booking
    const forbiddenView = await request(app)
      .get(`/api/bookings/${first.body.data._id}`)
      .set('Authorization', `Bearer ${guestTwoToken}`);
    expect(forbiddenView.status).toBe(403);
  });

  test('prevents concurrent double-bookings using transactions', async () => {
    const { guestOneToken, guestTwoToken, listingId } = await setupHostListingAndGuests();

    const payload = {
      listingId,
      checkIn: futureDate(20),
      checkOut: futureDate(24),
      guests: 2,
    };

    const [resA, resB] = await Promise.all([
      request(app).post('/api/bookings').set('Authorization', `Bearer ${guestOneToken}`).send(payload),
      request(app).post('/api/bookings').set('Authorization', `Bearer ${guestTwoToken}`).send(payload),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  test('allows cancelling a booking to free up dates', async () => {
    const { guestOneToken, guestTwoToken, listingId } = await setupHostListingAndGuests();

    const created = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ listingId, checkIn: futureDate(30), checkOut: futureDate(33), guests: 2 });
    expect(created.status).toBe(201);

    const cancelled = await request(app)
      .patch(`/api/bookings/${created.body.data._id}/status`)
      .set('Authorization', `Bearer ${guestOneToken}`)
      .send({ status: 'cancelled' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('cancelled');

    const rebooked = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestTwoToken}`)
      .send({ listingId, checkIn: futureDate(30), checkOut: futureDate(33), guests: 2 });
    expect(rebooked.status).toBe(201);
  });
});
