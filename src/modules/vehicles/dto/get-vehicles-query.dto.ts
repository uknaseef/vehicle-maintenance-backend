import { ApiPropertyOptional } from '@nestjs/swagger';
import { VehicleType } from '@prisma/client';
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
}

