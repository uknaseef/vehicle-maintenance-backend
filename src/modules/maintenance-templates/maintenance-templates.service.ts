import { Injectable, NotFoundException } from '@nestjs/common';
import type { MaintenanceCategory, VehicleType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { GetMaintenanceTemplatesQueryDto } from './dto/get-maintenance-templates-query.dto.js';

export interface MaintenanceTemplateResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: MaintenanceCategory;
  vehicleTypes: VehicleType[];
  defaultIntervalKm: number | null;
  defaultIntervalDays: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TEMPLATE_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  category: true,
  vehicleTypes: true,
  defaultIntervalKm: true,
  defaultIntervalDays: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class MaintenanceTemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: GetMaintenanceTemplatesQueryDto,
  ): Promise<MaintenanceTemplateResponse[]> {
    const isActive = query.isActive ?? true;

    return this.prisma.maintenanceTemplate.findMany({
      where: {
        isActive,
        ...(query.vehicleType
          ? { vehicleTypes: { has: query.vehicleType } }
          : {}),
        ...(query.category ? { category: query.category } : {}),
      },
      select: TEMPLATE_SELECT,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async findOne(id: string): Promise<MaintenanceTemplateResponse> {
    const template = await this.prisma.maintenanceTemplate.findUnique({
      where: { id },
      select: TEMPLATE_SELECT,
    });

    if (!template) {
      throw new NotFoundException('Maintenance template not found');
    }

    return template;
  }
}

