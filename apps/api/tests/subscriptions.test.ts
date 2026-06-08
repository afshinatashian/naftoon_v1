import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import app from '../src/app.js';

const request = supertest(app);
const API = '/api/v1';

describe('Subscriptions — Plans & Subscription Flow', () => {
  let accessToken: string;

  it('GET /subscriptions/plans — retrieves available plans', async () => {
    const res = await request.get(`${API}/subscriptions/plans`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.plans)).toBe(true);
    expect(res.body.data.plans.length).toBeGreaterThan(0);
  });

  it('GET /subscriptions — unauthenticated request returns 401', async () => {
    const res = await request.get(`${API}/subscriptions`);
    expect(res.status).toBe(401);
  });

  it('Full auth flow — register, login, then check subscription', async () => {
    // Register
    const registerRes = await request.post(`${API}/auth/register`).send({
      email: `sub_test_${Date.now()}@example.com`,
      password: 'TestPassword123!',
      firstName: 'Sub',
      lastName: 'Test',
    });
    expect(registerRes.status).toBe(201);

    // Login
    const loginRes = await request
      .post(`${API}/auth/login`)
      .send({
        email: registerRes.body.data.user.email,
        password: 'TestPassword123!',
      });
    expect(loginRes.status).toBe(200);
    accessToken = loginRes.body.data.accessToken;

    // Get subscription (should have none initially)
    const subRes = await request
      .get(`${API}/subscriptions`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(subRes.status).toBe(200);
    expect(subRes.body.success).toBe(true);
  });
});
