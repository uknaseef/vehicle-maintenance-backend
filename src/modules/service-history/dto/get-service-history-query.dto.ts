import { ApiPropertyOptional } from '@nestjs/swagger';
import { MaintenanceCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

export class GetServiceHistoryQueryDto {
  @ApiPropertyOptional({
    description: 'Filter service history by vehicle UUID',
    example: '11111111-1111-4111-8111-111111111111',
  })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiPropertyOptional({
    enum: MaintenanceCategory,
    description: 'Filter service history by maintenance category',
    example: MaintenanceCategory.ENGINE,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategory;
}

