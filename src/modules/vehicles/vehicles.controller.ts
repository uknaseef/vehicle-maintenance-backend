import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAccessGuard } from '../../common/guards/jwt-access.guard.js';
import { CreateVehicleDto } from './dto/create-vehicle.dto.js';
import { GetVehiclesQueryDto } from './dto/get-vehicles-query.dto.js';
import { UpdateOdometerDto } from './dto/update-odometer.dto.js';
import { UpdateVehicleDto } from './dto/update-vehicle.dto.js';
import { type VehicleResponse, VehiclesService } from './vehicles.service.js';

@ApiTags('Vehicles')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a new vehicle (Car or Bike)' })
  @ApiResponse({ status: 201, description: 'Vehicle created successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid payload or catalog mismatch',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateVehicleDto,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "List logged-in user's vehicles" })
  @ApiResponse({ status: 200, description: 'Vehicles returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetVehiclesQueryDto,
  ): Promise<VehicleResponse[]> {
    return this.vehiclesService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle details by ID' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle details returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update vehicle details' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle updated successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid payload or catalog mismatch',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.update(userId, id, dto);
  }

  @Patch(':id/odometer')
  @ApiOperation({ summary: 'Update vehicle odometer reading' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Odometer updated successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid odometer reading or less than current reading',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  updateOdometer(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOdometerDto,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.updateOdometer(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a vehicle' })
  @ApiParam({ name: 'id', description: 'Vehicle UUID' })
  @ApiResponse({ status: 200, description: 'Vehicle deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    return this.vehiclesService.remove(userId, id);
  }
}
