import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  MaintenanceCategory,
  type VehicleMaintenanceSchedule,
  type VehicleType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MaintenanceCalculationService } from '../maintenance-calculation/maintenance-calculation.service.js';
import { MaintenanceStatus } from '../maintenance-calculation/maintenance-calculation.types.js';
import { VehiclesService } from '../vehicles/vehicles.service.js';
import { CompleteMaintenanceScheduleDto } from './dto/complete-maintenance-schedule.dto.js';
import { CreateMaintenanceScheduleDto } from './dto/create-maintenance-schedule.dto.js';
import { GetMaintenanceSchedulesQueryDto } from './dto/get-maintenance-schedules-query.dto.js';
import { UpdateMaintenanceScheduleDto } from './dto/update-maintenance-schedule.dto.js';

export interface MaintenanceScheduleResponse {
  id: string;
  vehicleId: string;
  templateId: string | null;
  name: string;
  description: string | null;
  category: MaintenanceCategory;
  intervalKm: number | null;
  intervalDays: number | null;
  lastServiceDate: Date | null;
  lastServiceOdometer: number | null;
  nextDueDate: Date | null;
  nextDueOdometer: number | null;
  isActive: boolean;
  notes: string | null;
  remainingKm: number | null;
  remainingDays: number | null;
  status: MaintenanceStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompletedMaintenanceResponse {
  schedule: MaintenanceScheduleResponse;
  serviceRecord: {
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
  };
}

interface ScheduleWithVehicle extends VehicleMaintenanceSchedule {
  vehicle: {
    id: string;
    userId: string;
    deletedAt: Date | null;
    currentOdometer: number;
    vehicleType: VehicleType;
  };
}

interface UserReminderThresholds {
  reminderDaysBefore: number;
  reminderDistanceBefore: number;
  currency: string;
}

@Injectable()
export class MaintenanceSchedulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vehiclesService: VehiclesService,
    private readonly calculationService: MaintenanceCalculationService,
  ) {}

  async create(
    userId: string,
    dto: CreateMaintenanceScheduleDto,
  ): Promise<MaintenanceScheduleResponse> {
    const vehicle = await this.vehiclesService.findOne(userId, dto.vehicleId);

    let template: {
      id: string;
      name: string;
      description: string | null;
      category: MaintenanceCategory;
      vehicleTypes: VehicleType[];
      defaultIntervalKm: number | null;
      defaultIntervalDays: number | null;
      isActive: boolean;
    } | null = null;

    if (dto.templateId) {
      template = await this.prisma.maintenanceTemplate.findUnique({
        where: { id: dto.templateId },
      });

      if (!template || !template.isActive) {
        throw new BadRequestException(
          'Selected maintenance template was not found or is inactive',
        );
      }

      if (!template.vehicleTypes.includes(vehicle.vehicleType)) {
        throw new BadRequestException(
          'Selected maintenance template does not apply to this vehicle type',
        );
      }
    }

    const name = dto.name || template?.name;
    if (!name) {
      throw new BadRequestException(
        'Schedule name is required when templateId is not provided',
      );
    }

    const description = dto.description ?? template?.description ?? null;
    const category =
      dto.category ?? template?.category ?? MaintenanceCategory.GENERAL;
    const intervalKm =
      dto.intervalKm !== undefined
        ? dto.intervalKm
        : (template?.defaultIntervalKm ?? null);
    const intervalDays =
      dto.intervalDays !== undefined
        ? dto.intervalDays
        : (template?.defaultIntervalDays ?? null);

    if (
      intervalKm === null &&
      intervalDays === null &&
      dto.nextDueOdometer === undefined &&
      dto.nextDueDate === undefined
    ) {
      throw new BadRequestException(
        'At least one of intervalKm, intervalDays, nextDueOdometer, or nextDueDate must be provided',
      );
    }

    const lastServiceDate = dto.lastServiceDate
      ? new Date(dto.lastServiceDate)
      : null;
    const lastServiceOdometer = dto.lastServiceOdometer ?? null;

    const { nextDueOdometer, nextDueDate } =
      this.calculationService.calculateNextDue({
        intervalKm,
        intervalDays,
        baseOdometer: lastServiceOdometer ?? vehicle.currentOdometer,
        baseDate: lastServiceDate ?? new Date(),
        explicitNextDueOdometer:
          dto.nextDueOdometer !== undefined ? dto.nextDueOdometer : undefined,
        explicitNextDueDate:
          dto.nextDueDate !== undefined ? new Date(dto.nextDueDate) : undefined,
      });

    const created = await this.prisma.vehicleMaintenanceSchedule.create({
      data: {
        vehicleId: vehicle.id,
        templateId: template?.id ?? null,
        name,
        description,
        category,
        intervalKm,
        intervalDays,
        lastServiceDate,
        lastServiceOdometer,
        nextDueDate,
        nextDueOdometer,
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });

    const thresholds = await this.getUserThresholds(userId);
    return this.toScheduleResponse(created, vehicle.currentOdometer, thresholds);
  }

  async findAll(
    userId: string,
    query: GetMaintenanceSchedulesQueryDto,
  ): Promise<MaintenanceScheduleResponse[]> {
    if (query.vehicleId) {
      await this.vehiclesService.findOne(userId, query.vehicleId);
    }

    const isActive = query.isActive ?? true;

    const schedules = await this.prisma.vehicleMaintenanceSchedule.findMany({
      where: {
        isActive,
        vehicle: {
          userId,
          deletedAt: null,
          ...(query.vehicleId ? { id: query.vehicleId } : {}),
        },
      },
      include: {
        vehicle: {
          select: {
            id: true,
            userId: true,
            deletedAt: true,
            currentOdometer: true,
            vehicleType: true,
          },
        },
      },
      orderBy: [{ nextDueDate: 'asc' }, { createdAt: 'desc' }],
    });

    const thresholds = await this.getUserThresholds(userId);
    const enriched = schedules.map((schedule) =>
      this.toScheduleResponse(
        schedule,
        schedule.vehicle.currentOdometer,
        thresholds,
      ),
    );

    if (query.status) {
      return enriched.filter((item) => item.status === query.status);
    }

    return enriched;
  }

  async findOne(
    userId: string,
    scheduleId: string,
  ): Promise<MaintenanceScheduleResponse> {
    const schedule = await this.findOwnedSchedule(userId, scheduleId);
    const thresholds = await this.getUserThresholds(userId);
    return this.toScheduleResponse(
      schedule,
      schedule.vehicle.currentOdometer,
      thresholds,
    );
  }

  async update(
    userId: string,
    scheduleId: string,
    dto: UpdateMaintenanceScheduleDto,
  ): Promise<MaintenanceScheduleResponse> {
    const existing = await this.findOwnedSchedule(userId, scheduleId);

    const intervalKm =
      dto.intervalKm !== undefined ? dto.intervalKm : existing.intervalKm;
    const intervalDays =
      dto.intervalDays !== undefined ? dto.intervalDays : existing.intervalDays;
    const lastServiceDate =
      dto.lastServiceDate !== undefined
        ? new Date(dto.lastServiceDate)
        : existing.lastServiceDate;
    const lastServiceOdometer =
      dto.lastServiceOdometer !== undefined
        ? dto.lastServiceOdometer
        : existing.lastServiceOdometer;

    const shouldRecalculate =
      dto.intervalKm !== undefined ||
      dto.intervalDays !== undefined ||
      dto.lastServiceDate !== undefined ||
      dto.lastServiceOdometer !== undefined ||
      dto.nextDueDate !== undefined ||
      dto.nextDueOdometer !== undefined;

    let nextDueDate = existing.nextDueDate;
    let nextDueOdometer = existing.nextDueOdometer;

    if (shouldRecalculate) {
      const calculated = this.calculationService.calculateNextDue({
        intervalKm,
        intervalDays,
        baseOdometer: lastServiceOdometer ?? existing.vehicle.currentOdometer,
        baseDate: lastServiceDate ?? new Date(),
        explicitNextDueOdometer:
          dto.nextDueOdometer !== undefined ? dto.nextDueOdometer : undefined,
        explicitNextDueDate:
          dto.nextDueDate !== undefined ? new Date(dto.nextDueDate) : undefined,
      });
      nextDueDate = calculated.nextDueDate;
      nextDueOdometer = calculated.nextDueOdometer;
    }

    const updated = await this.prisma.vehicleMaintenanceSchedule.update({
      where: { id: scheduleId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.intervalKm !== undefined ? { intervalKm } : {}),
        ...(dto.intervalDays !== undefined ? { intervalDays } : {}),
        ...(dto.lastServiceDate !== undefined ? { lastServiceDate } : {}),
        ...(dto.lastServiceOdometer !== undefined
          ? { lastServiceOdometer }
          : {}),
        ...(shouldRecalculate ? { nextDueDate, nextDueOdometer } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });

    const thresholds = await this.getUserThresholds(userId);
    return this.toScheduleResponse(
      updated,
      existing.vehicle.currentOdometer,
      thresholds,
    );
  }

  async remove(
    userId: string,
    scheduleId: string,
  ): Promise<{ message: string }> {
    await this.findOwnedSchedule(userId, scheduleId);

    await this.prisma.vehicleMaintenanceSchedule.delete({
      where: { id: scheduleId },
    });

    return { message: 'Maintenance schedule deleted successfully' };
  }

  async complete(
    userId: string,
    scheduleId: string,
    dto: CompleteMaintenanceScheduleDto,
  ): Promise<CompletedMaintenanceResponse> {
    const existing = await this.findOwnedSchedule(userId, scheduleId);
    const thresholds = await this.getUserThresholds(userId);

    const serviceDate = dto.serviceDate ? new Date(dto.serviceDate) : new Date();
    const odometerAtService = dto.odometerAtService;
    const nextVehicleOdometer = Math.max(
      existing.vehicle.currentOdometer,
      odometerAtService,
    );

    const { nextDueOdometer, nextDueDate } =
      this.calculationService.calculateNextDue({
        intervalKm: existing.intervalKm,
        intervalDays: existing.intervalDays,
        baseOdometer: odometerAtService,
        baseDate: serviceDate,
      });

    const { updatedSchedule, createdRecord } = await this.prisma.$transaction(
      async (tx) => {
        if (odometerAtService > existing.vehicle.currentOdometer) {
          await tx.vehicle.update({
            where: { id: existing.vehicleId },
            data: {
              currentOdometer: odometerAtService,
              odometerUpdatedAt: new Date(),
            },
          });
        }

        const record = await tx.serviceHistory.create({
          data: {
            vehicleId: existing.vehicleId,
            scheduleId: existing.id,
            userId,
            serviceName: existing.name,
            category: existing.category,
            serviceDate,
            odometerAtService,
            ...(dto.cost !== undefined ? { cost: dto.cost } : {}),
            currency: dto.currency ?? thresholds.currency,
            ...(dto.serviceProvider !== undefined
              ? { serviceProvider: dto.serviceProvider }
              : {}),
            ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
          },
        });

        const schedule = await tx.vehicleMaintenanceSchedule.update({
          where: { id: existing.id },
          data: {
            lastServiceDate: serviceDate,
            lastServiceOdometer: odometerAtService,
            nextDueDate,
            nextDueOdometer,
          },
        });

        return { updatedSchedule: schedule, createdRecord: record };
      },
    );

    return {
      schedule: this.toScheduleResponse(
        updatedSchedule,
        nextVehicleOdometer,
        thresholds,
      ),
      serviceRecord: {
        id: createdRecord.id,
        vehicleId: createdRecord.vehicleId,
        scheduleId: createdRecord.scheduleId,
        userId: createdRecord.userId,
        serviceName: createdRecord.serviceName,
        category: createdRecord.category,
        serviceDate: createdRecord.serviceDate,
        odometerAtService: createdRecord.odometerAtService,
        cost: createdRecord.cost ? createdRecord.cost.toString() : null,
        currency: createdRecord.currency,
        serviceProvider: createdRecord.serviceProvider,
        notes: createdRecord.notes,
        createdAt: createdRecord.createdAt,
        updatedAt: createdRecord.updatedAt,
      },
    };
  }

  private async findOwnedSchedule(
    userId: string,
    scheduleId: string,
  ): Promise<ScheduleWithVehicle> {
    const schedule = await this.prisma.vehicleMaintenanceSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        vehicle: {
          select: {
            id: true,
            userId: true,
            deletedAt: true,
            currentOdometer: true,
            vehicleType: true,
          },
        },
      },
    });

    if (!schedule || schedule.vehicle.deletedAt !== null) {
      throw new NotFoundException('Maintenance schedule not found');
    }

    if (schedule.vehicle.userId !== userId) {
      throw new ForbiddenException(
        'You do not have access to this maintenance schedule',
      );
    }

    return schedule;
  }

  private async getUserThresholds(
    userId: string,
  ): Promise<UserReminderThresholds> {
    const prefs = await this.prisma.userPreference.findUnique({
      where: { userId },
      select: {
        reminderDaysBefore: true,
        reminderDistanceBefore: true,
        currency: true,
      },
    });

    return {
      reminderDaysBefore: prefs?.reminderDaysBefore ?? 7,
      reminderDistanceBefore: prefs?.reminderDistanceBefore ?? 500,
      currency: prefs?.currency ?? 'USD',
    };
  }

  private toScheduleResponse(
    schedule: VehicleMaintenanceSchedule,
    currentOdometer: number,
    thresholds: UserReminderThresholds,
  ): MaintenanceScheduleResponse {
    const evaluated = this.calculationService.evaluateSchedule({
      currentOdometer,
      nextDueOdometer: schedule.nextDueOdometer,
      nextDueDate: schedule.nextDueDate,
      reminderDaysBefore: thresholds.reminderDaysBefore,
      reminderDistanceBefore: thresholds.reminderDistanceBefore,
    });

    return {
      id: schedule.id,
      vehicleId: schedule.vehicleId,
      templateId: schedule.templateId,
      name: schedule.name,
      description: schedule.description,
      category: schedule.category,
      intervalKm: schedule.intervalKm,
      intervalDays: schedule.intervalDays,
      lastServiceDate: schedule.lastServiceDate,
      lastServiceOdometer: schedule.lastServiceOdometer,
      nextDueDate: schedule.nextDueDate,
      nextDueOdometer: schedule.nextDueOdometer,
      isActive: schedule.isActive,
      notes: schedule.notes,
      remainingKm: evaluated.remainingKm,
      remainingDays: evaluated.remainingDays,
      status: evaluated.status,
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    };
  }
}

