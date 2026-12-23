import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { randomUUID } from 'node:crypto';

export async function createTestContext() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.init();

  const prisma = app.get(PrismaService);
  const suffix = randomUUID();
  const password = 'TestPassword123!';
  const passwordHash = await bcrypt.hash(password, 10);

  const customer = await prisma.user.create({
    data: {
      name: 'E2E Customer',
      email: `customer-${suffix}@test.local`,
      passwordHash,
      role: 'CUSTOMER',
    },
  });

  const provider = await prisma.user.create({
    data: {
      name: 'E2E Provider',
      email: `provider-${suffix}@test.local`,
      passwordHash,
      role: 'SERVICE_PROVIDER',
      availability: 'AVAILABLE',
    },
  });

  const provider2 = await prisma.user.create({
    data: {
      name: 'E2E Provider Two',
      email: `provider2-${suffix}@test.local`,
      passwordHash,
      role: 'SERVICE_PROVIDER',
      availability: 'AVAILABLE',
    },
  });

  const login = async (email: string) => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password })
      .expect(201);

    return response.body.accessToken as string;
  };

  const customerToken = await login(customer.email);
  const providerToken = await login(provider.email);
  const provider2Token = await login(provider2.email);

  return {
    app,
    prisma,
    customer,
    provider,
    provider2,
    customerToken,
    providerToken,
    provider2Token,
    async cleanup() {
      await prisma.serviceRequest.deleteMany({
        where: {
          OR: [
            { customerId: customer.id },
            { providerId: provider.id },
            { providerId: provider2.id },
          ],
        },
      });

      await prisma.user.deleteMany({
        where: {
          id: {
            in: [customer.id, provider.id, provider2.id],
          },
        },
      });

      await app.close();
    },
  };
}
