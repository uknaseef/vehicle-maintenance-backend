import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type FuelType,
  type Vehicle,
  VehicleBodyType,
  VehicleType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateVehicleDto } from './dto/create-vehicle.dto.js';
import { GetVehiclesQueryDto } from './dto/get-vehicles-query.dto.js';
import { UpdateOdometerDto } from './dto/update-odometer.dto.js';
import { UpdateVehicleDto } from './dto/update-vehicle.dto.js';

export interface VehicleResponse {
  id: string;
  userId: string;
  vehicleType: VehicleType;
  bodyType: VehicleBodyType | null;
  brandId: string | null;
  modelId: string | null;
  brandName: string;
  modelName: string;
  isCustomBrandModel: boolean;
  nickname: string | null;
  year: number | null;
  registrationNumber: string | null;
  vin: string | null;
  color: string | null;
  fuelType: FuelType | null;
  currentOdometer: number;
  odometerUpdatedAt: Date | null;
  purchaseDate: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ResolvedBrandModel {
  brandId: string | null;
  modelId: string | null;
  brandName: string;
  modelName: string;
  isCustomBrandModel: boolean;
}

const VEHICLE_SELECT = {
  id: true,
  userId: true,
  vehicleType: true,
  bodyType: true,
  brandId: true,
  modelId: true,
  brandName: true,
  modelName: true,
  isCustomBrandModel: true,
  nickname: true,
  year: true,
  registrationNumber: true,
  vin: true,
  color: true,
  fuelType: true,
  currentOdometer: true,
  odometerUpdatedAt: true,
  purchaseDate: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
} as const;

const ALLOWED_BODY_TYPES_BY_VEHICLE_TYPE: Record<
  VehicleType,
  readonly VehicleBodyType[]
> = {
  [VehicleType.CAR]: [
    VehicleBodyType.SEDAN,
    VehicleBodyType.SUV,
    VehicleBodyType.HATCHBACK,
    VehicleBodyType.COUPE,
    VehicleBodyType.CONVERTIBLE,
    VehicleBodyType.WAGON,
    VehicleBodyType.MPV,
    VehicleBodyType.PICKUP,
    VehicleBodyType.VAN,
    VehicleBodyType.OTHER,
  ],
  [VehicleType.BIKE]: [
    VehicleBodyType.BIKE,
    VehicleBodyType.SCOOTER,
    VehicleBodyType.CRUISER,
    VehicleBodyType.SPORTS_BIKE,
    VehicleBodyType.MOPED,
    VehicleBodyType.OTHER,
  ],
};

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    dto: CreateVehicleDto,
  ): Promise<VehicleResponse> {
    this.validateBodyType(dto.vehicleType, dto.bodyType);

    const resolved = await this.resolveBrandAndModel({
      vehicleType: dto.vehicleType,
      brandId: dto.brandId,
      modelId: dto.modelId,
      brandName: dto.brandName,
      modelName: dto.modelName,
    });

    const initialOdometer = dto.currentOdometer ?? 0;

    return this.prisma.vehicle.create({
      data: {
        userId,
        vehicleType: dto.vehicleType,
        ...(dto.bodyType !== undefined ? { bodyType: dto.bodyType } : {}),
        ...resolved,
        ...(dto.nickname !== undefined ? { nickname: dto.nickname } : {}),
        ...(dto.year !== undefined ? { year: dto.year } : {}),
        ...(dto.registrationNumber !== undefined
          ? { registrationNumber: dto.registrationNumber }
          : {}),
        ...(dto.vin !== undefined ? { vin: dto.vin } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.fuelType !== undefined ? { fuelType: dto.fuelType } : {}),
        currentOdometer: initialOdometer,
        ...(dto.currentOdometer !== undefined
          ? { odometerUpdatedAt: new Date() }
          : {}),
        ...(dto.purchaseDate !== undefined
          ? { purchaseDate: new Date(dto.purchaseDate) }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      select: VEHICLE_SELECT,
    });
  }

  async findAll(
    userId: string,
    query: GetVehiclesQueryDto,
  ): Promise<VehicleResponse[]> {
    return this.prisma.vehicle.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(query.vehicleType ? { vehicleType: query.vehicleType } : {}),
        ...(query.bodyType ? { bodyType: query.bodyType } : {}),
      },
      select: VEHICLE_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, vehicleId: string): Promise<VehicleResponse> {
    const vehicle = await this.findOwnedVehicle(userId, vehicleId);
    const { deletedAt: _deletedAt, ...response } = vehicle;
    return response;
  }

  async update(
    userId: string,
    vehicleId: string,
    dto: UpdateVehicleDto,
  ): Promise<VehicleResponse> {
    const existing = await this.findOwnedVehicle(userId, vehicleId);
    const effectiveVehicleType = dto.vehicleType ?? existing.vehicleType;
    const effectiveBodyType =
      dto.bodyType !== undefined ? dto.bodyType : existing.bodyType;

    this.validateBodyType(effectiveVehicleType, effectiveBodyType);

    const shouldResolveBrandModel =
      dto.vehicleType !== undefined ||
      dto.brandId !== undefined ||
      dto.modelId !== undefined ||
      dto.brandName !== undefined ||
      dto.modelName !== undefined;

    let brandModelUpdate: ResolvedBrandModel | undefined;

    if (shouldResolveBrandModel) {
      const nextBrandId =
        dto.brandName !== undefined && dto.brandId === undefined
          ? undefined
          : (dto.brandId ?? existing.brandId ?? undefined);

      const nextModelId =
        dto.modelName !== undefined && dto.modelId === undefined
          ? undefined
          : dto.brandName !== undefined && dto.modelId === undefined
            ? undefined
            : (dto.modelId ?? existing.modelId ?? undefined);

      brandModelUpdate = await this.resolveBrandAndModel({
        vehicleType: effectiveVehicleType,
        brandId: nextBrandId,
        modelId: nextModelId,
        brandName: dto.brandName ?? existing.brandName,
        modelName: dto.modelName ?? existing.modelName,
      });
    }

    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        ...(dto.vehicleType !== undefined
          ? { vehicleType: dto.vehicleType }
          : {}),
        ...(dto.bodyType !== undefined ? { bodyType: dto.bodyType } : {}),
        ...brandModelUpdate,
        ...(dto.nickname !== undefined ? { nickname: dto.nickname } : {}),
        ...(dto.year !== undefined ? { year: dto.year } : {}),
        ...(dto.registrationNumber !== undefined
          ? { registrationNumber: dto.registrationNumber }
          : {}),
        ...(dto.vin !== undefined ? { vin: dto.vin } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.fuelType !== undefined ? { fuelType: dto.fuelType } : {}),
        ...(dto.currentOdometer !== undefined
          ? {
              currentOdometer: dto.currentOdometer,
              odometerUpdatedAt: new Date(),
            }
          : {}),
        ...(dto.purchaseDate !== undefined
          ? { purchaseDate: new Date(dto.purchaseDate) }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      select: VEHICLE_SELECT,
    });
  }

  async updateOdometer(
    userId: string,
    vehicleId: string,
    dto: UpdateOdometerDto,
  ): Promise<VehicleResponse> {
    const existing = await this.findOwnedVehicle(userId, vehicleId);

    if (dto.odometer < existing.currentOdometer) {
      throw new BadRequestException(
        'New odometer reading cannot be less than the current odometer reading',
      );
    }

    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        currentOdometer: dto.odometer,
        odometerUpdatedAt: new Date(),
      },
      select: VEHICLE_SELECT,
    });
  }

  async remove(
    userId: string,
    vehicleId: string,
  ): Promise<{ message: string }> {
    await this.findOwnedVehicle(userId, vehicleId);

    await this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: { deletedAt: new Date() },
    });

    return { message: 'Vehicle deleted successfully' };
  }

  private validateBodyType(
    vehicleType: VehicleType,
    bodyType?: VehicleBodyType | null,
  ): void {
    if (!bodyType) {
      return;
    }

    const allowed = ALLOWED_BODY_TYPES_BY_VEHICLE_TYPE[vehicleType];
    if (!allowed.includes(bodyType)) {
      throw new BadRequestException(
        `bodyType ${bodyType} is not valid for vehicleType ${vehicleType}`,
      );
    }
  }

  private async findOwnedVehicle(
    userId: string,
    vehicleId: string,
  ): Promise<Vehicle> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.userId !== userId) {
      throw new ForbiddenException('You do not have access to this vehicle');
    }

    return vehicle;
  }

  private async resolveBrandAndModel(input: {
    vehicleType: VehicleType;
    brandId?: string;
    modelId?: string;
    brandName?: string;
    modelName?: string;
  }): Promise<ResolvedBrandModel> {
    if (input.modelId) {
      const model = await this.prisma.vehicleModel.findFirst({
        where: { id: input.modelId, isActive: true },
        include: { brand: true },
      });

      if (!model || !model.brand.isActive) {
        throw new BadRequestException(
          'Selected vehicle model was not found or is inactive',
        );
      }

      if (input.brandId && model.brandId !== input.brandId) {
        throw new BadRequestException(
          'Selected model does not belong to the specified brand',
        );
      }

      if (model.vehicleType !== input.vehicleType) {
        throw new BadRequestException(
          'Selected model does not match the specified vehicleType',
        );
      }

      return {
        brandId: model.brandId,
        modelId: model.id,
        brandName: model.brand.name,
        modelName: model.name,
        isCustomBrandModel: false,
      };
    }

    if (input.brandId) {
      const brand = await this.prisma.vehicleBrand.findFirst({
        where: { id: input.brandId, isActive: true },
      });

      if (!brand) {
        throw new BadRequestException(
          'Selected vehicle brand was not found or is inactive',
        );
      }

      if (!brand.vehicleTypes.includes(input.vehicleType)) {
        throw new BadRequestException(
          'Selected brand does not support the specified vehicleType',
        );
      }

      if (!input.modelName) {
        throw new BadRequestException(
          'modelName is required when modelId is not provided',
        );
      }

      return {
        brandId: brand.id,
        modelId: null,
        brandName: brand.name,
        modelName: input.modelName,
        isCustomBrandModel: true,
      };
    }

    if (!input.brandName) {
      throw new BadRequestException(
        'Either brandId or brandName must be provided',
      );
    }

    if (!input.modelName) {
      throw new BadRequestException(
        'Either modelId or modelName must be provided',
      );
    }

    return {
      brandId: null,
      modelId: null,
      brandName: input.brandName,
      modelName: input.modelName,
      isCustomBrandModel: true,
    };
  }
}
