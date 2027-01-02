const request = require('supertest');
const app = require('../src/app');

describe('Auth API', () => {
  test('registers a new user, hashes password, and returns JWT token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123',
      role: 'host',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('ada@example.com');
    expect(res.body.data.user.role).toBe('host');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Password123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Grace Duplicate',
      email: 'grace@example.com',
      password: 'Password123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  test('logs in with valid credentials and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alan Turing',
      email: 'alan@example.com',
      password: 'Password123',
    });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'alan@example.com',
      password: 'WrongPassword',
    });
    expect(bad.status).toBe(401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'alan@example.com',
      password: 'Password123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${ok.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('alan@example.com');
  });

  test('returns 401 on protected endpoint without token and 400 on invalid payload', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const invalid = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  test('updates profile fields while keeping role immutable', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Guest User',
      email: 'profile@example.com',
      password: 'Password123',
      role: 'guest',
    });
    const token = reg.body.data.token;

    const updated = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Updated Guest',
        bio: 'Traveler and architecture enthusiast.',
        role: 'host',
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Updated Guest');
    expect(updated.body.data.user.bio).toBe('Traveler and architecture enthusiast.');
    expect(updated.body.data.user.role).toBe('guest');
  });

  test('accepts uploaded raster avatar data URI and rejects SVG data URI', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Photo User',
      email: 'photo@example.com',
      password: 'Password123',
      role: 'guest',
    });
    const token = reg.body.data.token;

    const validWebp =
      'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    const ok = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatar: validWebp });
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.avatar).toBe(validWebp);

    const svgBad = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatar: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' });
    expect(svgBad.status).toBe(400);
    expect(svgBad.body.success).toBe(false);
  });
});
