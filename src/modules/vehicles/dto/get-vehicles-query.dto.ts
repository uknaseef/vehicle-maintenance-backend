import { ApiPropertyOptional } from '@nestjs/swagger';
import { VehicleBodyType, VehicleType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';

export class GetVehiclesQueryDto {
  @ApiPropertyOptional({
    enum: VehicleType,
    description: 'Filter vehicles by type (CAR or BIKE)',
    example: VehicleType.CAR,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @ApiPropertyOptional({
    enum: VehicleBodyType,
    description:
      'Filter vehicles by body type (e.g., SUV, SEDAN, SCOOTER, BIKE)',
    example: VehicleBodyType.SUV,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(VehicleBodyType)
  bodyType?: VehicleBodyType;
}

