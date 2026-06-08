import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import app from '../src/app.js';

const request = supertest(app);
const API = '/api/v1';

describe('Inquiries — submission', () => {
  it('POST /inquiries — submits a valid inquiry', async () => {
    const res = await request.post(`${API}/inquiries`).send({
      name: 'Test Company',
      email: 'buyer@company.com',
      subject: 'Bulk order inquiry',
      message: 'We are interested in purchasing products.',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('POST /inquiries — rejects missing required fields', async () => {
    const res = await request.post(`${API}/inquiries`).send({ email: 'x@x.com' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
