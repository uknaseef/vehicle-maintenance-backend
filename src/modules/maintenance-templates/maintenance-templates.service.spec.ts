import { NotFoundException } from '@nestjs/common';
import { MaintenanceCategory, VehicleType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { MaintenanceTemplatesService } from './maintenance-templates.service.js';

describe('MaintenanceTemplatesService', () => {
  let service: MaintenanceTemplatesService;
  let prisma: {
    maintenanceTemplate: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const sampleTemplate = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Engine Oil & Filter Change',
    slug: 'engine-oil-filter-change',
    description: 'Replace engine oil and oil filter',
    category: MaintenanceCategory.ENGINE,
    vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
    defaultIntervalKm: 5000,
    defaultIntervalDays: 180,
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  };

  beforeEach(() => {
    prisma = {
      maintenanceTemplate: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
    };
    service = new MaintenanceTemplatesService(
      prisma as unknown as PrismaService,
    );
  });

  it('lists active templates filtered by vehicleType and category', async () => {
    prisma.maintenanceTemplate.findMany.mockResolvedValue([sampleTemplate]);

    const result = await service.findAll({
      vehicleType: VehicleType.BIKE,
      category: MaintenanceCategory.ENGINE,
    });

    expect(result).toEqual([sampleTemplate]);
    expect(prisma.maintenanceTemplate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          isActive: true,
          vehicleTypes: { has: VehicleType.BIKE },
          category: MaintenanceCategory.ENGINE,
        },
      }),
    );
  });

  it('returns a template by ID', async () => {
    prisma.maintenanceTemplate.findUnique.mockResolvedValue(sampleTemplate);

    const result = await service.findOne(sampleTemplate.id);
    expect(result).toEqual(sampleTemplate);
  });

  it('throws NotFoundException when template does not exist', async () => {
    prisma.maintenanceTemplate.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

