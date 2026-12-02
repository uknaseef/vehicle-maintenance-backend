import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { MaintenanceCategory, VehicleType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { VehiclesService } from '../vehicles/vehicles.service.js';
import { ServiceHistoryService } from './service-history.service.js';

describe('ServiceHistoryService', () => {
  let service: ServiceHistoryService;
  let vehiclesService: { findOne: ReturnType<typeof vi.fn> };
  let prisma: {
    userPreference: { findUnique: ReturnType<typeof vi.fn> };
    serviceHistory: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  const userId = '11111111-1111-4111-8111-111111111111';
  const vehicleId = '22222222-2222-4222-8222-222222222222';
  const recordId = '33333333-3333-4333-8333-333333333333';

  beforeEach(() => {
    vehiclesService = {
      findOne: vi.fn().mockResolvedValue({
        id: vehicleId,
        userId,
        vehicleType: VehicleType.CAR,
        currentOdometer: 10000,
      }),
    };

    prisma = {
      userPreference: {
        findUnique: vi.fn().mockResolvedValue({ currency: 'USD' }),
      },
      serviceHistory: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
      $transaction: vi.fn(),
    };

    service = new ServiceHistoryService(
      prisma as unknown as PrismaService,
      vehiclesService as unknown as VehiclesService,
    );
  });

  it('creates a manual service history record and updates higher odometer', async () => {
    const txVehicleUpdate = vi.fn();
    const txHistoryCreate = vi.fn().mockResolvedValue({
      id: recordId,
      vehicleId,
      scheduleId: null,
      userId,
      serviceName: 'Brake Pad Replacement',
      category: MaintenanceCategory.BRAKES,
      serviceDate: new Date('2026-12-01T00:00:00.000Z'),
      odometerAtService: 11200,
      cost: { toString: () => '120.50' },
      currency: 'USD',
      serviceProvider: 'City Motors',
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          vehicle: { update: txVehicleUpdate },
          serviceHistory: { create: txHistoryCreate },
        }),
    );

    const result = await service.create(userId, {
      vehicleId,
      serviceName: 'Brake Pad Replacement',
      category: MaintenanceCategory.BRAKES,
      serviceDate: '2026-12-01T00:00:00.000Z',
      odometerAtService: 11200,
      cost: 120.5,
      serviceProvider: 'City Motors',
    });

    expect(txVehicleUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: vehicleId },
        data: expect.objectContaining({ currentOdometer: 11200 }),
      }),
    );
    expect(result.cost).toBe('120.50');
    expect(result.currency).toBe('USD');
  });

  it('throws ForbiddenException when accessing another user record', async () => {
    prisma.serviceHistory.findUnique.mockResolvedValue({
      id: recordId,
      userId: '99999999-9999-4999-8999-999999999999',
      vehicle: { deletedAt: null },
    });

    await expect(service.findOne(userId, recordId)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('throws NotFoundException when record does not exist', async () => {
    prisma.serviceHistory.findUnique.mockResolvedValue(null);

    await expect(service.findOne(userId, recordId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

