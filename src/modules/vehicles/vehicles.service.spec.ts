import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FuelType, VehicleBodyType, VehicleType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { VehiclesService } from './vehicles.service.js';

describe('VehiclesService', () => {
  let service: VehiclesService;

  const mockPrisma = {
    vehicleBrand: {
      findFirst: vi.fn(),
    },
    vehicleModel: {
      findFirst: vi.fn(),
    },
    vehicle: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        VehiclesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = moduleRef.get(VehiclesService);
  });

  it('creates a vehicle from catalog brand and model', async () => {
    mockPrisma.vehicleModel.findFirst.mockResolvedValue({
      id: 'model-1',
      brandId: 'brand-1',
      name: 'Corolla',
      vehicleType: VehicleType.CAR,
      isActive: true,
      brand: {
        id: 'brand-1',
        name: 'Toyota',
        isActive: true,
      },
    });

    const createdVehicle = {
      id: 'vehicle-1',
      userId: 'user-1',
      vehicleType: VehicleType.CAR,
      brandId: 'brand-1',
      modelId: 'model-1',
      brandName: 'Toyota',
      modelName: 'Corolla',
      isCustomBrandModel: false,
      nickname: 'Daily Car',
      year: 2022,
      registrationNumber: 'MH-12-AB-1234',
      vin: null,
      color: 'White',
      fuelType: FuelType.PETROL,
      currentOdometer: 10000,
      odometerUpdatedAt: new Date(),
      purchaseDate: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockPrisma.vehicle.create.mockResolvedValue(createdVehicle);

    const result = await service.create('user-1', {
      vehicleType: VehicleType.CAR,
      brandId: 'brand-1',
      modelId: 'model-1',
      nickname: 'Daily Car',
      year: 2022,
      registrationNumber: 'MH-12-AB-1234',
      color: 'White',
      fuelType: FuelType.PETROL,
      currentOdometer: 10000,
    });

    expect(result).toEqual(createdVehicle);
    expect(mockPrisma.vehicle.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          brandId: 'brand-1',
          modelId: 'model-1',
          brandName: 'Toyota',
          modelName: 'Corolla',
          isCustomBrandModel: false,
        }),
      }),
    );
  });

  it('creates a vehicle with manual brandName and modelName', async () => {
    const createdVehicle = {
      id: 'vehicle-2',
      userId: 'user-1',
      vehicleType: VehicleType.BIKE,
      brandId: null,
      modelId: null,
      brandName: 'Triumph',
      modelName: 'Speed 400',
      isCustomBrandModel: true,
      nickname: null,
      year: 2024,
      registrationNumber: null,
      vin: null,
      color: null,
      fuelType: FuelType.PETROL,
      currentOdometer: 0,
      odometerUpdatedAt: null,
      purchaseDate: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockPrisma.vehicle.create.mockResolvedValue(createdVehicle);

    const result = await service.create('user-1', {
      vehicleType: VehicleType.BIKE,
      brandName: 'Triumph',
      modelName: 'Speed 400',
      year: 2024,
      fuelType: FuelType.PETROL,
    });

    expect(result.isCustomBrandModel).toBe(true);
    expect(result.brandName).toBe('Triumph');
    expect(result.modelName).toBe('Speed 400');
  });

  it('rejects create when neither brandId nor brandName is provided', async () => {
    await expect(
      service.create('user-1', {
        vehicleType: VehicleType.CAR,
        modelName: 'Custom Model',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws ForbiddenException when accessing another user vehicle', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'other-user',
      deletedAt: null,
    });

    await expect(service.findOne('user-1', 'vehicle-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws NotFoundException when vehicle does not exist or is soft-deleted', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue(null);

    await expect(service.findOne('user-1', 'missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates odometer when new reading is greater than or equal to current', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      currentOdometer: 5000,
      deletedAt: null,
    });
    mockPrisma.vehicle.update.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      currentOdometer: 5500,
    });

    const result = await service.updateOdometer('user-1', 'vehicle-1', {
      odometer: 5500,
    });

    expect(result.currentOdometer).toBe(5500);
  });

  it('rejects odometer update when new reading is less than current', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      currentOdometer: 5000,
      deletedAt: null,
    });

    await expect(
      service.updateOdometer('user-1', 'vehicle-1', { odometer: 4500 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('soft-deletes an owned vehicle by setting deletedAt', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      deletedAt: null,
    });
    mockPrisma.vehicle.update.mockResolvedValue({
      id: 'vehicle-1',
      deletedAt: new Date(),
    });

    const result = await service.remove('user-1', 'vehicle-1');

    expect(result).toEqual({ message: 'Vehicle deleted successfully' });
    expect(mockPrisma.vehicle.update).toHaveBeenCalledWith({
      where: { id: 'vehicle-1' },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it('creates a car with a valid bodyType such as SUV', async () => {
    mockPrisma.vehicle.create.mockResolvedValue({
      id: 'vehicle-2',
      userId: 'user-1',
      vehicleType: VehicleType.CAR,
      bodyType: VehicleBodyType.SUV,
      brandId: null,
      modelId: null,
      brandName: 'Hyundai',
      modelName: 'Creta',
      isCustomBrandModel: true,
    });

    const result = await service.create('user-1', {
      vehicleType: VehicleType.CAR,
      bodyType: VehicleBodyType.SUV,
      brandName: 'Hyundai',
      modelName: 'Creta',
    });

    expect(result.bodyType).toBe(VehicleBodyType.SUV);
    expect(mockPrisma.vehicle.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          vehicleType: VehicleType.CAR,
          bodyType: VehicleBodyType.SUV,
        }),
      }),
    );
  });

  it('creates a 2-wheeler with a valid bodyType such as SCOOTER', async () => {
    mockPrisma.vehicle.create.mockResolvedValue({
      id: 'vehicle-3',
      userId: 'user-1',
      vehicleType: VehicleType.BIKE,
      bodyType: VehicleBodyType.SCOOTER,
      brandId: null,
      modelId: null,
      brandName: 'Honda',
      modelName: 'Activa',
      isCustomBrandModel: true,
    });

    const result = await service.create('user-1', {
      vehicleType: VehicleType.BIKE,
      bodyType: VehicleBodyType.SCOOTER,
      brandName: 'Honda',
      modelName: 'Activa',
    });

    expect(result.bodyType).toBe(VehicleBodyType.SCOOTER);
  });

  it('rejects incompatible bodyType for the given vehicleType on create', async () => {
    await expect(
      service.create('user-1', {
        vehicleType: VehicleType.CAR,
        bodyType: VehicleBodyType.SCOOTER,
        brandName: 'Toyota',
        modelName: 'Corolla',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create('user-1', {
        vehicleType: VehicleType.BIKE,
        bodyType: VehicleBodyType.SEDAN,
        brandName: 'Yamaha',
        modelName: 'R15',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects incompatible bodyType on update', async () => {
    mockPrisma.vehicle.findFirst.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      vehicleType: VehicleType.CAR,
      bodyType: VehicleBodyType.SUV,
      brandId: null,
      modelId: null,
      brandName: 'Hyundai',
      modelName: 'Creta',
      deletedAt: null,
    });

    await expect(
      service.update('user-1', 'vehicle-1', {
        bodyType: VehicleBodyType.BIKE,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('filters vehicles by bodyType in findAll', async () => {
    mockPrisma.vehicle.findMany.mockResolvedValue([]);

    await service.findAll('user-1', {
      vehicleType: VehicleType.CAR,
      bodyType: VehicleBodyType.SEDAN,
    });

    expect(mockPrisma.vehicle.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-1',
          deletedAt: null,
          vehicleType: VehicleType.CAR,
          bodyType: VehicleBodyType.SEDAN,
        },
      }),
    );
  });
});

