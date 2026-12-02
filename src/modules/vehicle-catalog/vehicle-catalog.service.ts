import { Injectable } from '@nestjs/common';
import type { Prisma, VehicleType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { GetBrandsQueryDto } from './dto/get-brands-query.dto.js';
import { GetModelsQueryDto } from './dto/get-models-query.dto.js';

export interface VehicleBrandCatalogItem {
  id: string;
  name: string;
  slug: string;
  vehicleTypes: VehicleType[];
  logoUrl: string | null;
}

export interface VehicleModelCatalogItem {
  id: string;
  brandId: string;
  name: string;
  vehicleType: VehicleType;
  brand: {
    id: string;
    name: string;
    slug: string;
  };
}

@Injectable()
export class VehicleCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async getBrands(
    query: GetBrandsQueryDto,
  ): Promise<VehicleBrandCatalogItem[]> {
    const where: Prisma.VehicleBrandWhereInput = {
      isActive: true,
      ...(query.vehicleType
        ? { vehicleTypes: { has: query.vehicleType } }
        : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    return this.prisma.vehicleBrand.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        vehicleTypes: true,
        logoUrl: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async getModels(
    query: GetModelsQueryDto,
  ): Promise<VehicleModelCatalogItem[]> {
    const where: Prisma.VehicleModelWhereInput = {
      isActive: true,
      brand: { isActive: true },
      ...(query.brandId ? { brandId: query.brandId } : {}),
      ...(query.vehicleType ? { vehicleType: query.vehicleType } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    return this.prisma.vehicleModel.findMany({
      where,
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
  }
}

