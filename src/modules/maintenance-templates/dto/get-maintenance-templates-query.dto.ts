import { ApiPropertyOptional } from '@nestjs/swagger';
import { MaintenanceCategory, VehicleType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

export class GetMaintenanceTemplatesQueryDto {
  @ApiPropertyOptional({
    enum: VehicleType,
    description: 'Filter templates by vehicle type (CAR or BIKE)',
    example: VehicleType.CAR,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @ApiPropertyOptional({
    enum: MaintenanceCategory,
    description: 'Filter templates by maintenance category',
    example: MaintenanceCategory.ENGINE,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategory;

  @ApiPropertyOptional({
    description: 'Filter by active status (defaults to true)',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;
}

