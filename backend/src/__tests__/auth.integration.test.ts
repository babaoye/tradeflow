import request from 'supertest';
import app from '../../app';

// Integration tests hit the real Express app with a test DB
// Run with: DATABASE_URL=<test_db> npm test --workspace=backend

describe('Auth API — Integration Tests', () => {
  const testEmail = `test-${Date.now()}@tradeflow.test`;
  const testPassword = 'TestPass1';
  let accessToken: string;

  describe('POST /api/v1/auth/register', () => {
    it('returns 201 and tokens on valid registration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
          firstName: 'Integration',
          lastName: 'Test',
          businessName: 'Test Business',
          tradeType: 'plumber',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      // refreshToken should be in httpOnly cookie, not body
      expect(res.body.data.tokens.refreshToken).toBeUndefined();
      expect(res.headers['set-cookie']).toBeDefined();
      accessToken = res.body.data.tokens.accessToken;
    });

    it('returns 409 on duplicate email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
          firstName: 'Dup',
          lastName: 'User',
          businessName: 'Dup Biz',
          tradeType: 'plumber',
        });
      expect(res.status).toBe(409);
    });

    it('returns 400 on missing required fields', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: 'bad' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 and access token on valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testEmail, password: testPassword });

      expect(res.status).toBe(200);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testEmail, password: 'WrongPass1' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns 200 with user data when authenticated', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe(testEmail);
    });

    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/refresh-token', () => {
    it('returns 401 without refresh cookie', async () => {
      const res = await request(app).post('/api/v1/auth/refresh-token');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('clears the refresh token cookie', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      const cookies = res.headers['set-cookie'] as string[];
      expect(cookies?.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
    });
  });
});
