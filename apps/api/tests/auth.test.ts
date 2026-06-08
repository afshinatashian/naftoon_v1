import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import app from '../src/app.js';

const request = supertest(app);
const API = '/api/v1';

describe('Auth — register & login flow', () => {
  const testUser = {
    email: `test_${Date.now()}@example.com`,
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User',
  };

  it('POST /auth/register — creates a new user', async () => {
    const res = await request.post(`${API}/auth/register`).send(testUser);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testUser.email);
  });

  it('POST /auth/login — returns access token', async () => {
    const res = await request
      .post(`${API}/auth/login`)
      .send({ email: testUser.email, password: testUser.password });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('POST /auth/login — rejects wrong password', async () => {
    const res = await request
      .post(`${API}/auth/login`)
      .send({ email: testUser.email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });
});
