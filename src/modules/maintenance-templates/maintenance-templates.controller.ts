import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { JwtAccessGuard } from '../../common/guards/jwt-access.guard.js';
import { GetMaintenanceTemplatesQueryDto } from './dto/get-maintenance-templates-query.dto.js';
import {
  type MaintenanceTemplateResponse,
  MaintenanceTemplatesService,
} from './maintenance-templates.service.js';

@ApiTags('Maintenance Templates')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('maintenance-templates')
export class MaintenanceTemplatesController {
  constructor(
    private readonly maintenanceTemplatesService: MaintenanceTemplatesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List default maintenance templates' })
  @ApiResponse({ status: 200, description: 'Maintenance templates returned' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query() query: GetMaintenanceTemplatesQueryDto,
  ): Promise<MaintenanceTemplateResponse[]> {
    return this.maintenanceTemplatesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a maintenance template by ID' })
  @ApiParam({ name: 'id', description: 'Maintenance template UUID' })
  @ApiResponse({ status: 200, description: 'Maintenance template returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Maintenance template not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MaintenanceTemplateResponse> {
    return this.maintenanceTemplatesService.findOne(id);
  }
}

