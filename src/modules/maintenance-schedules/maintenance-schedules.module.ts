import { Module } from '@nestjs/common';
import { MaintenanceCalculationModule } from '../maintenance-calculation/maintenance-calculation.module.js';
import { VehiclesModule } from '../vehicles/vehicles.module.js';
import { MaintenanceSchedulesController } from './maintenance-schedules.controller.js';
import { MaintenanceSchedulesService } from './maintenance-schedules.service.js';

@Module({
  imports: [VehiclesModule, MaintenanceCalculationModule],
  controllers: [MaintenanceSchedulesController],
  providers: [MaintenanceSchedulesService],
  exports: [MaintenanceSchedulesService],
})
export class MaintenanceSchedulesModule {}

