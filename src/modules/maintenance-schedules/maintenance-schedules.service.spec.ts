import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { MaintenanceCategory, VehicleType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { MaintenanceCalculationService } from '../maintenance-calculation/maintenance-calculation.service.js';
import { MaintenanceStatus } from '../maintenance-calculation/maintenance-calculation.types.js';
import type { VehiclesService } from '../vehicles/vehicles.service.js';
import { MaintenanceSchedulesService } from './maintenance-schedules.service.js';

describe('MaintenanceSchedulesService', () => {
  let service: MaintenanceSchedulesService;
  let vehiclesService: { findOne: ReturnType<typeof vi.fn> };
  let prisma: {
    maintenanceTemplate: { findUnique: ReturnType<typeof vi.fn> };
    vehicleMaintenanceSchedule: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    userPreference: { findUnique: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };

  const userId = '11111111-1111-4111-8111-111111111111';
  const vehicleId = '22222222-2222-4222-8222-222222222222';
  const scheduleId = '33333333-3333-4333-8333-333333333333';
  const templateId = '44444444-4444-4444-8444-444444444444';

  const baseVehicle = {
    id: vehicleId,
    userId,
    vehicleType: VehicleType.CAR,
    currentOdometer: 10000,
    deletedAt: null,
  };

  beforeEach(() => {
    vehiclesService = {
      findOne: vi.fn().mockResolvedValue(baseVehicle),
    };

    prisma = {
      maintenanceTemplate: { findUnique: vi.fn() },
      vehicleMaintenanceSchedule: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      userPreference: {
        findUnique: vi.fn().mockResolvedValue({
          reminderDaysBefore: 7,
          reminderDistanceBefore: 500,
          currency: 'USD',
        }),
      },
      $transaction: vi.fn(),
    };

    service = new MaintenanceSchedulesService(
      prisma as unknown as PrismaService,
      vehiclesService as unknown as VehiclesService,
      new MaintenanceCalculationService(),
    );
  });

  it('creates a schedule from a template and computes next due values', async () => {
    prisma.maintenanceTemplate.findUnique.mockResolvedValue({
      id: templateId,
      name: 'Engine Oil & Filter Change',
      description: 'Replace oil',
      category: MaintenanceCategory.ENGINE,
      vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
      defaultIntervalKm: 5000,
      defaultIntervalDays: 180,
      isActive: true,
    });

    prisma.vehicleMaintenanceSchedule.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => ({
        id: scheduleId,
        ...data,
        isActive: true,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    const result = await service.create(userId, {
      vehicleId,
      templateId,
    });

    expect(result.name).toBe('Engine Oil & Filter Change');
    expect(result.nextDueOdometer).toBe(15000);
    expect(result.remainingKm).toBe(5000);
    expect(result.status).toBe(MaintenanceStatus.UPCOMING);
  });

  it('rejects template that does not match vehicleType', async () => {
    prisma.maintenanceTemplate.findUnique.mockResolvedValue({
      id: templateId,
      name: 'Chain Lubrication',
      description: null,
      category: MaintenanceCategory.CHAIN_DRIVE,
      vehicleTypes: [VehicleType.BIKE],
      defaultIntervalKm: 500,
      defaultIntervalDays: 30,
      isActive: true,
    });

    await expect(
      service.create(userId, { vehicleId, templateId }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws ForbiddenException when accessing another user schedule', async () => {
    prisma.vehicleMaintenanceSchedule.findUnique.mockResolvedValue({
      id: scheduleId,
      vehicleId,
      vehicle: {
        ...baseVehicle,
        userId: '99999999-9999-4999-8999-999999999999',
      },
    });

    await expect(service.findOne(userId, scheduleId)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('throws NotFoundException when schedule is missing', async () => {
    prisma.vehicleMaintenanceSchedule.findUnique.mockResolvedValue(null);

    await expect(service.findOne(userId, scheduleId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('completes maintenance inside a transaction, logs history, and updates schedule', async () => {
    const existingSchedule = {
      id: scheduleId,
      vehicleId,
      templateId: null,
      name: 'Oil Change',
      description: null,
      category: MaintenanceCategory.ENGINE,
      intervalKm: 5000,
      intervalDays: 180,
      lastServiceDate: null,
      lastServiceOdometer: null,
      nextDueDate: new Date('2026-12-01T00:00:00.000Z'),
      nextDueOdometer: 10000,
      isActive: true,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      vehicle: baseVehicle,
    };

    prisma.vehicleMaintenanceSchedule.findUnique.mockResolvedValue(
      existingSchedule,
    );

    const txVehicleUpdate = vi.fn();
    const txHistoryCreate = vi.fn().mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
      vehicleId,
      scheduleId,
      userId,
      serviceName: 'Oil Change',
      category: MaintenanceCategory.ENGINE,
      serviceDate: new Date('2026-12-02T10:00:00.000Z'),
      odometerAtService: 10500,
      cost: { toString: () => '75.00' },
      currency: 'USD',
      serviceProvider: 'QuickLube',
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const txScheduleUpdate = vi.fn().mockResolvedValue({
      ...existingSchedule,
      lastServiceDate: new Date('2026-12-02T10:00:00.000Z'),
      lastServiceOdometer: 10500,
      nextDueOdometer: 15500,
      nextDueDate: new Date('2027-05-31T10:00:00.000Z'),
    });

    prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          vehicle: { update: txVehicleUpdate },
          serviceHistory: { create: txHistoryCreate },
          vehicleMaintenanceSchedule: { update: txScheduleUpdate },
        }),
    );

    const result = await service.complete(userId, scheduleId, {
      odometerAtService: 10500,
      serviceDate: '2026-12-02T10:00:00.000Z',
      cost: 75,
      serviceProvider: 'QuickLube',
    });

    expect(txVehicleUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: vehicleId },
        data: expect.objectContaining({ currentOdometer: 10500 }),
      }),
    );
    expect(result.schedule.nextDueOdometer).toBe(15500);
    expect(result.schedule.remainingKm).toBe(5000);
    expect(result.schedule.status).toBe(MaintenanceStatus.UPCOMING);
    expect(result.serviceRecord.cost).toBe('75.00');
  });
});

