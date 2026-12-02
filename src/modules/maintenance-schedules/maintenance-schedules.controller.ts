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
import { CompleteMaintenanceScheduleDto } from './dto/complete-maintenance-schedule.dto.js';
import { CreateMaintenanceScheduleDto } from './dto/create-maintenance-schedule.dto.js';
import { GetMaintenanceSchedulesQueryDto } from './dto/get-maintenance-schedules-query.dto.js';
import { UpdateMaintenanceScheduleDto } from './dto/update-maintenance-schedule.dto.js';
import {
  type CompletedMaintenanceResponse,
  type MaintenanceScheduleResponse,
  MaintenanceSchedulesService,
} from './maintenance-schedules.service.js';

@ApiTags('Maintenance Schedules')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('maintenance-schedules')
export class MaintenanceSchedulesController {
  constructor(
    private readonly maintenanceSchedulesService: MaintenanceSchedulesService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Create a maintenance schedule from a template or custom rules',
  })
  @ApiResponse({
    status: 201,
    description: 'Maintenance schedule created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid payload, template mismatch, or missing intervals',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMaintenanceScheduleDto,
  ): Promise<MaintenanceScheduleResponse> {
    return this.maintenanceSchedulesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List maintenance schedules with calculated due status',
  })
  @ApiResponse({ status: 200, description: 'Maintenance schedules returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetMaintenanceSchedulesQueryDto,
  ): Promise<MaintenanceScheduleResponse[]> {
    return this.maintenanceSchedulesService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a maintenance schedule by ID' })
  @ApiParam({ name: 'id', description: 'Maintenance schedule UUID' })
  @ApiResponse({ status: 200, description: 'Maintenance schedule returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Maintenance schedule not found' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MaintenanceScheduleResponse> {
    return this.maintenanceSchedulesService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a maintenance schedule' })
  @ApiParam({ name: 'id', description: 'Maintenance schedule UUID' })
  @ApiResponse({
    status: 200,
    description: 'Maintenance schedule updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Maintenance schedule not found' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMaintenanceScheduleDto,
  ): Promise<MaintenanceScheduleResponse> {
    return this.maintenanceSchedulesService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a maintenance schedule' })
  @ApiParam({ name: 'id', description: 'Maintenance schedule UUID' })
  @ApiResponse({
    status: 200,
    description: 'Maintenance schedule deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Maintenance schedule not found' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    return this.maintenanceSchedulesService.remove(userId, id);
  }

  @Post(':id/complete')
  @ApiOperation({
    summary:
      'Complete a maintenance schedule, log service history, and recalculate next due dates',
  })
  @ApiParam({ name: 'id', description: 'Maintenance schedule UUID' })
  @ApiResponse({
    status: 201,
    description: 'Maintenance completed and service history logged',
  })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Maintenance schedule not found' })
  complete(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CompleteMaintenanceScheduleDto,
  ): Promise<CompletedMaintenanceResponse> {
    return this.maintenanceSchedulesService.complete(userId, id, dto);
  }
}

