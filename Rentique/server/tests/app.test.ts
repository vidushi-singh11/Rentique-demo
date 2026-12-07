import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('Express API App Smoke & Auth Guards', () => {
  const app = createApp();

  it('GET /api/v1/health returns 200', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/v1/unknown returns standardized 404', async () => {
    const res = await request(app).get('/api/v1/unknown-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid register payload with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects /auth/refresh without cookie with 401', async () => {
    const res = await request(app).post('/api/v1/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated /auth/send-otp and /auth/verify-otp with 401', async () => {
    const sendRes = await request(app).post('/api/v1/auth/send-otp').send({ phone: '9876543210' });
    expect(sendRes.status).toBe(401);

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ phone: '9876543210', otp: '123456' });
    expect(verifyRes.status).toBe(401);
  });

  it('validates /auth/forgot-password and /auth/reset-password payloads', async () => {
    const forgotRes = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'bad' });
    expect(forgotRes.status).toBe(422);

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'short', password: '123' });
    expect(resetRes.status).toBe(422);
  });
});
