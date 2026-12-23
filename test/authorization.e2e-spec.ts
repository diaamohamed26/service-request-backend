import { describe, it, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestContext } from './e2e-helpers.js';

describe('Authorization (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  async function createRequest() {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/requests')
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .send({
        pickupLatitude: 30.0444,
        pickupLongitude: 31.2357,
        destinationLatitude: 30.0131,
        destinationLongitude: 31.2089,
      })
      .expect(201);

    return response.body;
  }

  it('rejects unauthenticated access to protected endpoints', async () => {
    await request(ctx.app.getHttpServer())
      .get('/api/requests')
      .expect(401);
  });

  it('prevents customers from accepting requests', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .expect(403);
  });

  it('prevents providers from creating requests', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/requests')
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .send({
        pickupLatitude: 30.0444,
        pickupLongitude: 31.2357,
        destinationLatitude: 30.0131,
        destinationLongitude: 31.2089,
      })
      .expect(403);
  });

  it('prevents customers from completing requests', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .expect(403);
  });

  it('prevents a different provider from completing an assigned request', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.provider2Token}`)
      .expect(403);

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);
  });

  it('prevents customers from changing provider availability', async () => {
    await request(ctx.app.getHttpServer())
      .patch('/api/providers/me/availability')
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .send({ availability: 'AVAILABLE' })
      .expect(403);
  });
});
