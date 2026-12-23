import { Test, TestingModule } from '@nestjs/testing';
import { ProvidersService } from './providers.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ProvidersService', () => {
  let service: ProvidersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProvidersService,
        { provide: PrismaService, useValue: { user: { updateMany: vi.fn(), findUnique: vi.fn() } } },
      ],
    }).compile();

    service = module.get<ProvidersService>(ProvidersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
