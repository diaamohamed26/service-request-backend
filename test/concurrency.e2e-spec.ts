import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestContext } from './e2e-helpers.js';

describe('Provider assignment concurrency (e2e)', () => {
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

  it('allows only one provider to accept the same request concurrently', async () => {
    const created = await createRequest();

    const results = await Promise.all([
      request(ctx.app.getHttpServer())
        .post(`/api/requests/${created.id}/accept`)
        .set('Authorization', `Bearer ${ctx.providerToken}`),

      request(ctx.app.getHttpServer())
        .post(`/api/requests/${created.id}/accept`)
        .set('Authorization', `Bearer ${ctx.provider2Token}`),
    ]);

    const statuses = results.map((result) => result.status).sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const savedRequest = await ctx.prisma.serviceRequest.findUnique({
      where: { id: created.id },
    });

    expect(savedRequest?.status).toBe('ACCEPTED');
    expect([ctx.provider.id, ctx.provider2.id]).toContain(
      savedRequest?.providerId,
    );

    const winningToken =
      savedRequest?.providerId === ctx.provider.id
        ? ctx.providerToken
        : ctx.provider2Token;

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/complete`)
      .set('Authorization', `Bearer ${winningToken}`)
      .expect(201);
  });

  it('prevents a provider from accepting a second active request', async () => {
    const first = await createRequest();
    const second = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${first.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${second.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(409);

    const savedSecond = await ctx.prisma.serviceRequest.findUnique({
      where: { id: second.id },
    });

    expect(savedSecond?.status).toBe('PENDING');
    expect(savedSecond?.providerId).toBeNull();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${first.id}/complete`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(201);
  });

  it('prevents an unavailable provider from accepting a request', async () => {
    await request(ctx.app.getHttpServer())
      .patch('/api/providers/me/availability')
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .send({ availability: 'UNAVAILABLE' })
      .expect(200);

    const created = await createRequest();

    await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`)
      .expect(403);
  });
});
