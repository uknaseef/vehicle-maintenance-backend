import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { envValidationSchema } from './config/env.validation.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { MaintenanceSchedulesModule } from './modules/maintenance-schedules/maintenance-schedules.module.js';
import { MaintenanceTemplatesModule } from './modules/maintenance-templates/maintenance-templates.module.js';
import { ServiceHistoryModule } from './modules/service-history/service-history.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { VehicleCatalogModule } from './modules/vehicle-catalog/vehicle-catalog.module.js';
import { VehiclesModule } from './modules/vehicles/vehicles.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    VehicleCatalogModule,
    VehiclesModule,
    MaintenanceTemplatesModule,
    MaintenanceSchedulesModule,
    ServiceHistoryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
