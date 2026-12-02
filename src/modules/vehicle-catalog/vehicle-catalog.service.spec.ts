import { Test } from '@nestjs/testing';
import { VehicleType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { VehicleCatalogService } from './vehicle-catalog.service.js';

describe('VehicleCatalogService', () => {
  let service: VehicleCatalogService;

  const mockPrisma = {
    vehicleBrand: {
      findMany: vi.fn(),
    },
    vehicleModel: {
      findMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        VehicleCatalogService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = moduleRef.get(VehicleCatalogService);
  });

  it('lists active brands filtered by vehicleType and search', async () => {
    const brands = [
      {
        id: 'brand-1',
        name: 'Honda',
        slug: 'honda',
        vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
        logoUrl: null,
      },
    ];
    mockPrisma.vehicleBrand.findMany.mockResolvedValue(brands);

    const result = await service.getBrands({
      vehicleType: VehicleType.BIKE,
      search: 'hon',
    });

    expect(result).toEqual(brands);
    expect(mockPrisma.vehicleBrand.findMany).toHaveBeenCalledWith({
      where: {
        isActive: true,
        vehicleTypes: { has: VehicleType.BIKE },
        name: { contains: 'hon', mode: 'insensitive' },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        vehicleTypes: true,
        logoUrl: true,
      },
      orderBy: { name: 'asc' },
    });
  });

  it('lists active models filtered by brandId, vehicleType, and search', async () => {
    const models = [
      {
        id: 'model-1',
        brandId: 'brand-1',
        name: 'CB350',
        vehicleType: VehicleType.BIKE,
        brand: { id: 'brand-1', name: 'Honda', slug: 'honda' },
      },
    ];
    mockPrisma.vehicleModel.findMany.mockResolvedValue(models);

    const result = await service.getModels({
      brandId: 'brand-1',
      vehicleType: VehicleType.BIKE,
      search: 'cb',
    });

    expect(result).toEqual(models);
    expect(mockPrisma.vehicleModel.findMany).toHaveBeenCalledWith({
      where: {
        isActive: true,
        brand: { isActive: true },
        brandId: 'brand-1',
        vehicleType: VehicleType.BIKE,
        name: { contains: 'cb', mode: 'insensitive' },
      },
      select: {
        id: true,
        brandId: true,
        name: true,
        vehicleType: true,
        brand: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: [{ name: 'asc' }],
    });
  });
});

