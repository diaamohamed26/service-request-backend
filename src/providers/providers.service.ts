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
    const result = await this.prisma.user.updateMany({
      where: {
        id: userId,
        role: 'SERVICE_PROVIDER',
      },
      data: {
        availability: dto.availability,
      },
    });

    if (result.count === 0) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) throw new NotFoundException('User not found');
      throw new ForbiddenException('Only service providers can update availability');
    }

    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        availability: true,
      },
    });
  }
}
