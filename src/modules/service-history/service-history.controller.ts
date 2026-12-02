import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CreateServiceHistoryDto } from './dto/create-service-history.dto.js';
import { GetServiceHistoryQueryDto } from './dto/get-service-history-query.dto.js';
import {
  type ServiceHistoryResponse,
  ServiceHistoryService,
} from './service-history.service.js';

@ApiTags('Service History')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('service-history')
export class ServiceHistoryController {
  constructor(private readonly serviceHistoryService: ServiceHistoryService) {}

  @Post()
  @ApiOperation({ summary: 'Log a manual service history record' })
  @ApiResponse({
    status: 201,
    description: 'Service history record created successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateServiceHistoryDto,
  ): Promise<ServiceHistoryResponse> {
    return this.serviceHistoryService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "List user's vehicle service history records" })
  @ApiResponse({ status: 200, description: 'Service history records returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetServiceHistoryQueryDto,
  ): Promise<ServiceHistoryResponse[]> {
    return this.serviceHistoryService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a service history record by ID' })
  @ApiParam({ name: 'id', description: 'Service history UUID' })
  @ApiResponse({ status: 200, description: 'Service history record returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({
    status: 404,
    description: 'Service history record not found',
  })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ServiceHistoryResponse> {
    return this.serviceHistoryService.findOne(userId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a service history record' })
  @ApiParam({ name: 'id', description: 'Service history UUID' })
  @ApiResponse({
    status: 200,
    description: 'Service history record deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({
    status: 404,
    description: 'Service history record not found',
  })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    return this.serviceHistoryService.remove(userId, id);
  }
}

