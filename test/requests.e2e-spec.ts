import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestContext } from './e2e-helpers.js';

describe('Requests lifecycle (e2e)', () => {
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

  it('allows a customer to create a request', async () => {
    const created = await createRequest();

    expect(created.id).toBeTruthy();
    expect(created.customerId).toBe(ctx.customer.id);
    expect(created.status).toBe('PENDING');
    expect(created.providerId).toBeNull();
  });

  it('allows a customer to list their own requests', async () => {
    const created = await createRequest();

    const response = await request(ctx.app.getHttpServer())
      .get('/api/requests')
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .expect(200);

    expect(response.body.some((item: { id: string }) => item.id === created.id))
      .toBe(true);
  });

  it('allows the requesting customer to cancel a pending request', async () => {
    const created = await createRequest();

    const response = await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/cancel`)
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .expect(201);

    expect(response.body.status).toBe('CANCELLED');
  });

  it('prevents cancellation after a request is accepted', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/cancel`)
      .set('Authorization', `Bearer ${ctx.customerToken}`)
      .expect(409);

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);
  });

  it('allows the assigned provider to complete an accepted request', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);

    const response = await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);

    expect(response.body.status).toBe('COMPLETED');
  });

  it('rejects an unassigned provider from completing a pending request', async () => {
    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(403);
  });
});
