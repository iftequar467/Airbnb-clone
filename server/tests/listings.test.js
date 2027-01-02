const request = require('supertest');
const app = require('../src/app');

const sampleListing = {
  title: 'Oceanfront Cliff Villa',
  description: 'A sunlit modern villa suspended over calm turquoise waters with private pool.',
  category: 'Beachfront',
  propertyType: 'Villa',
  pricePerNight: 220,
  cleaningFee: 40,
  maxGuests: 4,
  bedrooms: 2,
  beds: 2,
  bathrooms: 2,
  address: '12 Sea View Road',
  city: 'Goa',
  country: 'India',
  lat: 15.59,
  lng: 73.74,
  amenities: ['Wi-Fi', 'Pool'],
  images: ['https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200'],
};

async function registerUser(email, role = 'guest') {
  const res = await request(app).post('/api/auth/register').send({
    name: `${role} user`,
    email,
    password: 'Password123',
    role,
  });
  return res.body.data.token;
}

describe('Listings API', () => {
  test('enforces host role on create and allows hosts to create, search, update, delete', async () => {
    const guestToken = await registerUser('guest@test.com', 'guest');
    const hostToken = await registerUser('host@test.com', 'host');
    const otherHostToken = await registerUser('otherhost@test.com', 'host');

    const denied = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send(sampleListing);
    expect(denied.status).toBe(403);

    const created = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send(sampleListing);
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    // Regex characters in search query must not crash or inject
    const safeSearch = await request(app).get('/api/listings?q=Goa(.*[+');
    expect(safeSearch.status).toBe(200);
    expect(safeSearch.body.data).toHaveLength(0);

    const filtered = await request(app).get('/api/listings?q=Oceanfront&guests=3&minPrice=200');
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);

    // Other host cannot edit
    const forbiddenEdit = await request(app)
      .patch(`/api/listings/${id}`)
      .set('Authorization', `Bearer ${otherHostToken}`)
      .send({ pricePerNight: 999 });
    expect(forbiddenEdit.status).toBe(403);

    const updated = await request(app)
      .patch(`/api/listings/${id}`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ pricePerNight: 250 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.pricePerNight).toBe(250);

    const removed = await request(app)
      .delete(`/api/listings/${id}`)
      .set('Authorization', `Bearer ${hostToken}`);
    expect(removed.status).toBe(200);
  });

  test('returns 400 on invalid ObjectId and 404 for unknown listing', async () => {
    const badId = await request(app).get('/api/listings/not-a-valid-id');
    expect(badId.status).toBe(400);
    expect(badId.body.success).toBe(false);

    const missing = await request(app).get('/api/listings/507f1f77bcf86cd799439011');
    expect(missing.status).toBe(404);
  });

  test('filters listings by map bounds and hides paused listings from public search', async () => {
    const hostToken = await registerUser('bounds@test.com', 'host');
    const created = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send(sampleListing);
    const id = created.body.data._id;

    const inside = await request(app).get('/api/listings?bounds=14,72,17,75');
    expect(inside.status).toBe(200);
    expect(inside.body.data).toHaveLength(1);

    const outside = await request(app).get('/api/listings?bounds=30,75,35,80');
    expect(outside.status).toBe(200);
    expect(outside.body.data).toHaveLength(0);

    const paused = await request(app)
      .patch(`/api/listings/${id}`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ isActive: false });
    expect(paused.status).toBe(200);
    expect(paused.body.data.isActive).toBe(false);

    const publicAfterPause = await request(app).get('/api/listings');
    expect(publicAfterPause.body.data).toHaveLength(0);
  });

  test('accepts uploaded raster data-URI listing photo and rejects SVG data URI', async () => {
    const hostToken = await registerUser('uploadhost@test.com', 'host');
    const validWebp =
      'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

    const ok = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ ...sampleListing, images: [validWebp] });
    expect(ok.status).toBe(201);
    expect(ok.body.data.images[0]).toBe(validWebp);

    const badSvg = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        ...sampleListing,
        images: ['data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
      });
    expect(badSvg.status).toBe(400);
    expect(badSvg.body.success).toBe(false);
  });
});
