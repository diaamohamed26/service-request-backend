import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RequestsService } from './requests.service.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { RequestQueryDto } from './dto/request-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@Controller('requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  create(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateRequestDto,
  ) {
    return this.requestsService.create(user.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string; role: UserRole },
    @Query() query: RequestQueryDto,
  ) {
    return this.requestsService.findAll(user.id, user.role, query);
  }

  @Post(':id/accept')
  @Roles(UserRole.SERVICE_PROVIDER)
  accept(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.requestsService.accept(id, user.id);
  }

  @Post(':id/complete')
  @Roles(UserRole.SERVICE_PROVIDER)
  complete(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.requestsService.complete(id, user.id);
  }

  @Post(':id/cancel')
  @Roles(UserRole.CUSTOMER)
  cancel(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.requestsService.cancel(id, user.id);
  }
}
