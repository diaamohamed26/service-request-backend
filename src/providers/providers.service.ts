import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';

@Injectable()
export class ProvidersService {
  constructor(private readonly prisma: PrismaService) {}

  async updateAvailability(userId: string, dto: UpdateAvailabilityDto) {
    return this.prisma.$transaction(async (tx) => {
      const providers = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${userId}::uuid
        FOR UPDATE
      `;

      if (providers.length === 0) {
        throw new NotFoundException('User not found');
      }

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (!user || user.role !== 'SERVICE_PROVIDER') {
        throw new ForbiddenException(
          'Only service providers can update availability',
        );
      }

      return tx.user.update({
        where: { id: userId },
        data: { availability: dto.availability },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          availability: true,
        },
      });
    });
  }
}
