import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { RequestQueryDto } from './dto/request-query.dto.js';

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerId: string, dto: CreateRequestDto) {
    return this.prisma.serviceRequest.create({
      data: {
        customerId,
        pickupLatitude: dto.pickupLatitude,
        pickupLongitude: dto.pickupLongitude,
        destinationLatitude: dto.destinationLatitude,
        destinationLongitude: dto.destinationLongitude,
      },
    });
  }

  async findAll(userId: string, role: string, query: RequestQueryDto) {
    if (role === 'CUSTOMER') {
      return this.prisma.serviceRequest.findMany({
        where: {
          customerId: userId,
          ...(query.status ? { status: query.status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          provider: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    }

    if (role === 'SERVICE_PROVIDER') {
      return this.prisma.serviceRequest.findMany({
        where: {
          OR: [
            { status: 'PENDING', providerId: null },
            { providerId: userId },
          ],
          ...(query.status ? { status: query.status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, name: true },
          },
        },
      });
    }

    throw new ForbiddenException('Access denied');
  }

  async accept(requestId: string, providerId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const providers = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT "id"
          FROM "users"
          WHERE "id" = ${providerId}::uuid
          FOR UPDATE
        `;

        if (providers.length === 0) {
          throw new ForbiddenException('Invalid service provider');
        }

        const provider = await tx.user.findUnique({
          where: { id: providerId },
          select: { role: true, availability: true },
        });

        if (!provider || provider.role !== 'SERVICE_PROVIDER') {
          throw new ForbiddenException(
            'Only service providers can accept requests',
          );
        }

        if (provider.availability !== 'AVAILABLE') {
          throw new ForbiddenException(
            'You must be available to accept requests',
          );
        }

        const activeRequest = await tx.serviceRequest.findFirst({
          where: { providerId, status: 'ACCEPTED' },
          select: { id: true },
        });

        if (activeRequest) {
          throw new ConflictException(
            'You already have an active request assigned to you',
          );
        }

        const result = await tx.serviceRequest.updateMany({
          where: {
            id: requestId,
            status: 'PENDING',
            providerId: null,
          },
          data: {
            providerId,
            status: 'ACCEPTED',
          },
        });

        if (result.count === 0) {
          const request = await tx.serviceRequest.findUnique({
            where: { id: requestId },
          });

          if (!request) {
            throw new NotFoundException('Request not found');
          }

          throw new ConflictException('Request is no longer available');
        }

        return tx.serviceRequest.findUnique({
          where: { id: requestId },
        });
      });
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'You already have an active request assigned to you',
        );
      }

      throw error;
    }
  }

  async complete(requestId: string, providerId: string) {
    const request = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) throw new NotFoundException('Request not found');

    if (request.providerId !== providerId) {
      throw new ForbiddenException(
        'You are not assigned to this request',
      );
    }

    if (request.status !== 'ACCEPTED') {
      throw new ConflictException(
        'Only accepted requests can be completed',
      );
    }

    const result = await this.prisma.serviceRequest.updateMany({
      where: {
        id: requestId,
        providerId,
        status: 'ACCEPTED',
      },
      data: { status: 'COMPLETED' },
    });

    if (result.count === 0) {
      throw new ConflictException('Request status has changed');
    }

    return this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
    });
  }

  async cancel(requestId: string, customerId: string) {
    const request = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId !== customerId) {
      throw new ForbiddenException(
        'You cannot cancel another customer request',
      );
    }

    if (request.status !== 'PENDING') {
      throw new ConflictException(
        'Only pending requests can be cancelled',
      );
    }

    const result = await this.prisma.serviceRequest.updateMany({
      where: {
        id: requestId,
        customerId,
        status: 'PENDING',
      },
      data: { status: 'CANCELLED' },
    });

    if (result.count === 0) {
      throw new ConflictException('Request status has changed');
    }

    return this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
    });
  }
}
