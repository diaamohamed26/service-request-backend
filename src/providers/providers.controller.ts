import {
  Body,
  Controller,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ProvidersService } from './providers.service.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@Controller('providers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SERVICE_PROVIDER)
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Patch('me/availability')
  updateAvailability(
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.providersService.updateAvailability(user.id, dto);
  }
}
