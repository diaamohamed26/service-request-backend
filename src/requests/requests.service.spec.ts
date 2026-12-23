import { Test, TestingModule } from '@nestjs/testing';
import { RequestsService } from './requests.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('RequestsService', () => {
  let service: RequestsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: PrismaService, useValue: { serviceRequest: {}, user: {} } },
      ],
    }).compile();

    service = module.get<RequestsService>(RequestsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
