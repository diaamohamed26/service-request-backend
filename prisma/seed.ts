import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not configured');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const password = 'Test12345!';
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      name: 'Test Customer',
      email: 'customer@example.com',
      passwordHash,
      role: 'CUSTOMER',
    },
  });

    await prisma.user.upsert({
    where: { email: 'provider@example.com' },
    update: {},
    create: {
      name: 'Test Provider',
      email: 'provider@example.com',
      passwordHash,
      role: 'SERVICE_PROVIDER',
      availability: 'AVAILABLE',
    },
  });

    await prisma.user.upsert({
    where: { email: 'provider2@example.com' },
    update: {},
    create: {
      name: 'Test Provider 2',
      email: 'provider2@example.com',
      passwordHash,
      role: 'SERVICE_PROVIDER',
      availability: 'AVAILABLE',
    },
  });
  console.log('Seed completed successfully.');
  console.log('Customer: customer@example.com');
  console.log('Provider: provider@example.com');
  console.log('Provider 2: provider2@example.com'); 
  console.log(`Password: ${password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
