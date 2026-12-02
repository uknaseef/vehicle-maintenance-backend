import { Module } from '@nestjs/common';
import { VehiclesModule } from '../vehicles/vehicles.module.js';
import { ServiceHistoryController } from './service-history.controller.js';
import { ServiceHistoryService } from './service-history.service.js';

@Module({
  imports: [VehiclesModule],
  controllers: [ServiceHistoryController],
  providers: [ServiceHistoryService],
  exports: [ServiceHistoryService],
})
export class ServiceHistoryModule {}

