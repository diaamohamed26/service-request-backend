import { Test, TestingModule } from '@nestjs/testing';
import { RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

describe('RequestsController', () => {
  let controller: RequestsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RequestsController],
      providers: [{
        provide: RequestsService,
        useValue: {
          create: vi.fn(),
          findAll: vi.fn(),
          accept: vi.fn(),
          complete: vi.fn(),
          cancel: vi.fn(),
        },
      }],
    }).compile();

    controller = module.get<RequestsController>(RequestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
