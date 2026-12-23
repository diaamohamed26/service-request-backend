import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from 'vitest';
import request from 'supertest';
import { createTestContext } from './e2e-helpers.js';

describe('Provider assignment concurrency (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  beforeEach(async () => {
    // Reset assignments left by previous tests.
    await ctx.prisma.serviceRequest.updateMany({
      where: {
        providerId: { in: [ctx.provider.id, ctx.provider2.id] },
        status: 'ACCEPTED',
      },
      data: {
        providerId: null,
        status: 'PENDING',
      },
    });

    await ctx.prisma.user.updateMany({
      where: { id: { in: [ctx.provider.id, ctx.provider2.id] } },
      data: { availability: 'AVAILABLE' },
    });
  });

  afterAll(async () => {
    if (ctx) {
      await ctx.cleanup();
    }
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

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const saved = await ctx.prisma.serviceRequest.findUnique({
      where: { id: created.id },
    });

    expect(saved?.status).toBe('ACCEPTED');
    expect([ctx.provider.id, ctx.provider2.id]).toContain(
      saved?.providerId,
    );
  });

  it('handles availability changes during request acceptance', async () => {
    const created = await createRequest();

    const [availabilityResult, acceptanceResult] = await Promise.all([
      request(ctx.app.getHttpServer())
        .patch('/api/providers/me/availability')
        .set('Authorization', `Bearer ${ctx.providerToken}`)
        .send({ availability: 'UNAVAILABLE' }),
      request(ctx.app.getHttpServer())
        .post(`/api/requests/${created.id}/accept`)
        .set('Authorization', `Bearer ${ctx.providerToken}`),
    ]);

    expect(availabilityResult.status).toBe(200);
    expect([201, 403]).toContain(acceptanceResult.status);

    const savedRequest = await ctx.prisma.serviceRequest.findUnique({
      where: { id: created.id },
    });

    const savedProvider = await ctx.prisma.user.findUnique({
      where: { id: ctx.provider.id },
    });

    expect(savedProvider?.availability).toBe('UNAVAILABLE');

    if (acceptanceResult.status === 201) {
      expect(savedRequest?.status).toBe('ACCEPTED');
      expect(savedRequest?.providerId).toBe(ctx.provider.id);
    } else {
      expect(savedRequest?.status).toBe('PENDING');
      expect(savedRequest?.providerId).toBeNull();
    }
  });

  it('prevents the same provider from accepting two different requests concurrently', async () => {
    const first = await createRequest();
    const second = await createRequest();

    const results = await Promise.all([
      request(ctx.app.getHttpServer())
        .post(`/api/requests/${first.id}/accept`)
        .set('Authorization', `Bearer ${ctx.providerToken}`),
      request(ctx.app.getHttpServer())
        .post(`/api/requests/${second.id}/accept`)
        .set('Authorization', `Bearer ${ctx.providerToken}`),
    ]);

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const activeRequests = await ctx.prisma.serviceRequest.count({
      where: {
        providerId: ctx.provider.id,
        status: 'ACCEPTED',
      },
    });

    expect(activeRequests).toBe(1);
  });

  it('prevents repeated acceptance of the same request', async () => {
    const created = await createRequest();

    const firstAttempt = await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`);

    const repeatedAttempt = await request(ctx.app.getHttpServer())
      .post(`/api/requests/${created.id}/accept`)
      .set('Authorization', `Bearer ${ctx.providerToken}`);

    expect(firstAttempt.status).toBe(201);
    expect(repeatedAttempt.status).toBe(409);

    const saved = await ctx.prisma.serviceRequest.findUnique({
      where: { id: created.id },
    });

    expect(saved?.status).toBe('ACCEPTED');
    expect(saved?.providerId).toBe(ctx.provider.id);

    const assignments = await ctx.prisma.serviceRequest.count({
      where: {
        id: created.id,
        providerId: ctx.provider.id,
      },
    });

    expect(assignments).toBe(1);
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
