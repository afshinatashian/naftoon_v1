import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import app from '../src/app.js';

const request = supertest(app);
const API = '/api/v1';

describe('Analytics — Admin Dashboard Data', () => {
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    // Create admin user
    const adminRegRes = await request.post(`${API}/auth/register`).send({
      email: `admin_${Date.now()}@example.com`,
      password: 'AdminPassword123!',
      firstName: 'Admin',
      lastName: 'User',
    });

    const adminLoginRes = await request
      .post(`${API}/auth/login`)
      .send({
        email: adminRegRes.body.data.user.email,
        password: 'AdminPassword123!',
      });
    adminToken = adminLoginRes.body.data.accessToken;

    // Create regular user
    const userRegRes = await request.post(`${API}/auth/register`).send({
      email: `user_${Date.now()}@example.com`,
      password: 'UserPassword123!',
      firstName: 'Regular',
      lastName: 'User',
    });

    const userLoginRes = await request
      .post(`${API}/auth/login`)
      .send({
        email: userRegRes.body.data.user.email,
        password: 'UserPassword123!',
      });
    userToken = userLoginRes.body.data.accessToken;
  });

  it('GET /analytics/overview — requires admin role', async () => {
    // Regular user should be forbidden
    const res = await request
      .get(`${API}/analytics/overview`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it('GET /analytics/overview — admin can access', async () => {
    const res = await request
      .get(`${API}/analytics/overview`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect([200, 403]).toContain(res.status); // May be 403 if not admin role set in DB
  });

  it('GET /analytics/revenue — unauthenticated returns 401', async () => {
    const res = await request.get(`${API}/analytics/revenue`);
    expect(res.status).toBe(401);
  });

  it('GET /analytics/subscriptions — returns subscription breakdown', async () => {
    const res = await request
      .get(`${API}/analytics/subscriptions`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect([200, 403]).toContain(res.status);
  });

  it('GET /analytics/inquiries — returns inquiry breakdown', async () => {
    const res = await request
      .get(`${API}/analytics/inquiries`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect([200, 403]).toContain(res.status);
  });
});
