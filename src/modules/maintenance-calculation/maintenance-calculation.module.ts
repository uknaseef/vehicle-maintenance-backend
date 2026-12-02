import { Module } from '@nestjs/common';
import { MaintenanceCalculationService } from './maintenance-calculation.service.js';

@Module({
  providers: [MaintenanceCalculationService],
  exports: [MaintenanceCalculationService],
})
export class MaintenanceCalculationModule {}

