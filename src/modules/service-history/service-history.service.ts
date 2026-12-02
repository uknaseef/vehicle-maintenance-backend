import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { MaintenanceCategory, ServiceHistory } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { VehiclesService } from '../vehicles/vehicles.service.js';
import { CreateServiceHistoryDto } from './dto/create-service-history.dto.js';
import { GetServiceHistoryQueryDto } from './dto/get-service-history-query.dto.js';

export interface ServiceHistoryResponse {
  id: string;
  vehicleId: string;
  scheduleId: string | null;
  userId: string;
  serviceName: string;
  category: MaintenanceCategory;
  serviceDate: Date;
  odometerAtService: number;
  cost: string | null;
  currency: string | null;
  serviceProvider: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class ServiceHistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vehiclesService: VehiclesService,
  ) {}

  async create(
    userId: string,
    dto: CreateServiceHistoryDto,
  ): Promise<ServiceHistoryResponse> {
    const vehicle = await this.vehiclesService.findOne(userId, dto.vehicleId);
    const currency =
      dto.currency ?? (await this.getUserDefaultCurrency(userId));

    const record = await this.prisma.$transaction(async (tx) => {
      if (dto.odometerAtService > vehicle.currentOdometer) {
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: {
            currentOdometer: dto.odometerAtService,
            odometerUpdatedAt: new Date(),
          },
        });
      }

      return tx.serviceHistory.create({
        data: {
          vehicleId: vehicle.id,
          userId,
          serviceName: dto.serviceName,
          category: dto.category,
          serviceDate: new Date(dto.serviceDate),
          odometerAtService: dto.odometerAtService,
          ...(dto.cost !== undefined ? { cost: dto.cost } : {}),
          currency,
          ...(dto.serviceProvider !== undefined
            ? { serviceProvider: dto.serviceProvider }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        },
      });
    });

    return this.toResponse(record);
  }

  async findAll(
    userId: string,
    query: GetServiceHistoryQueryDto,
  ): Promise<ServiceHistoryResponse[]> {
    if (query.vehicleId) {
      await this.vehiclesService.findOne(userId, query.vehicleId);
    }

    const records = await this.prisma.serviceHistory.findMany({
      where: {
        userId,
        vehicle: {
          deletedAt: null,
          ...(query.vehicleId ? { id: query.vehicleId } : {}),
        },
        ...(query.category ? { category: query.category } : {}),
      },
      orderBy: [{ serviceDate: 'desc' }, { createdAt: 'desc' }],
    });

    return records.map((record) => this.toResponse(record));
  }

  async findOne(
    userId: string,
    recordId: string,
  ): Promise<ServiceHistoryResponse> {
    const record = await this.findOwnedRecord(userId, recordId);
    return this.toResponse(record);
  }

  async remove(
    userId: string,
    recordId: string,
  ): Promise<{ message: string }> {
    await this.findOwnedRecord(userId, recordId);

    await this.prisma.serviceHistory.delete({
      where: { id: recordId },
    });

    return { message: 'Service history record deleted successfully' };
  }

  private async findOwnedRecord(
    userId: string,
    recordId: string,
  ): Promise<ServiceHistory> {
    const record = await this.prisma.serviceHistory.findUnique({
      where: { id: recordId },
      include: {
        vehicle: {
          select: { deletedAt: true },
        },
      },
    });

    if (!record || record.vehicle.deletedAt !== null) {
      throw new NotFoundException('Service history record not found');
    }

    if (record.userId !== userId) {
      throw new ForbiddenException(
        'You do not have access to this service history record',
      );
    }

    return record;
  }

  private async getUserDefaultCurrency(userId: string): Promise<string> {
    const prefs = await this.prisma.userPreference.findUnique({
      where: { userId },
      select: { currency: true },
    });

    return prefs?.currency ?? 'USD';
  }

  private toResponse(record: ServiceHistory): ServiceHistoryResponse {
    return {
      id: record.id,
      vehicleId: record.vehicleId,
      scheduleId: record.scheduleId,
      userId: record.userId,
      serviceName: record.serviceName,
      category: record.category,
      serviceDate: record.serviceDate,
      odometerAtService: record.odometerAtService,
      cost: record.cost ? record.cost.toString() : null,
      currency: record.currency,
      serviceProvider: record.serviceProvider,
      notes: record.notes,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}

