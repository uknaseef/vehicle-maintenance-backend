import { Module } from '@nestjs/common';
import { MaintenanceTemplatesController } from './maintenance-templates.controller.js';
import { MaintenanceTemplatesService } from './maintenance-templates.service.js';

@Module({
  controllers: [MaintenanceTemplatesController],
  providers: [MaintenanceTemplatesService],
  exports: [MaintenanceTemplatesService],
})
export class MaintenanceTemplatesModule {}

