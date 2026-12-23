import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestContext } from './e2e-helpers.js';

describe('Authentication (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  it('logs in with valid credentials', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: ctx.customer.email,
        password: 'TestPassword123!',
      })
      .expect(201);

    expect(response.body.accessToken).toBeTruthy();
    expect(response.body.user.email).toBe(ctx.customer.email);
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('rejects an incorrect password', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: ctx.customer.email,
        password: 'WrongPassword123!',
      })
      .expect(401);
  });

  it('rejects invalid login input', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'not-an-email',
        password: 'short',
      })
      .expect(400);
  });
});
