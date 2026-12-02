import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetBrandsQueryDto } from './dto/get-brands-query.dto.js';
import { GetModelsQueryDto } from './dto/get-models-query.dto.js';
import {
  type VehicleBrandCatalogItem,
  VehicleCatalogService,
  type VehicleModelCatalogItem,
} from './vehicle-catalog.service.js';

@ApiTags('Vehicle Catalog')
@Controller('vehicle-catalog')
export class VehicleCatalogController {
  constructor(private readonly vehicleCatalogService: VehicleCatalogService) {}

  @Get('brands')
  @ApiOperation({ summary: 'List supported vehicle brands from catalog' })
  @ApiResponse({ status: 200, description: 'Vehicle brands returned' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  getBrands(
    @Query() query: GetBrandsQueryDto,
  ): Promise<VehicleBrandCatalogItem[]> {
    return this.vehicleCatalogService.getBrands(query);
  }

  @Get('models')
  @ApiOperation({ summary: 'List supported vehicle models from catalog' })
  @ApiResponse({ status: 200, description: 'Vehicle models returned' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  getModels(
    @Query() query: GetModelsQueryDto,
  ): Promise<VehicleModelCatalogItem[]> {
    return this.vehicleCatalogService.getModels(query);
  }
}

