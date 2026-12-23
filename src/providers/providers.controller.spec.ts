import { Test, TestingModule } from '@nestjs/testing';
import { ProvidersController } from './providers.controller.js';
import { ProvidersService } from './providers.service.js';

describe('ProvidersController', () => {
  let controller: ProvidersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProvidersController],
      providers: [{ provide: ProvidersService, useValue: { updateAvailability: vi.fn() } }],
    }).compile();

    controller = module.get<ProvidersController>(ProvidersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
