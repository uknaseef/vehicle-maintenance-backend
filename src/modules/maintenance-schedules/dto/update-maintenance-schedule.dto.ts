import { ApiPropertyOptional } from '@nestjs/swagger';
import { MaintenanceCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateMaintenanceScheduleDto {
  @ApiPropertyOptional({
    description: 'Schedule name',
    example: 'Engine Oil & Filter Change',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    description: 'Description of the maintenance task',
    example: 'Replace synthetic engine oil and oil filter',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    enum: MaintenanceCategory,
    description: 'Maintenance category',
    example: MaintenanceCategory.ENGINE,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategory;

  @ApiPropertyOptional({
    description: 'Distance interval in kilometres',
    example: 5000,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  intervalKm?: number | null;

  @ApiPropertyOptional({
    description: 'Time interval in days',
    example: 180,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  intervalDays?: number | null;

  @ApiPropertyOptional({
    description: 'ISO 8601 UTC date of the last service',
    example: '2026-10-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  lastServiceDate?: string;

  @ApiPropertyOptional({
    description: 'Odometer reading at the last service',
    example: 15000,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  lastServiceOdometer?: number;

  @ApiPropertyOptional({
    description: 'Explicit next due UTC date',
    example: '2027-03-30T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  nextDueDate?: string;

  @ApiPropertyOptional({
    description: 'Explicit next due odometer',
    example: 20000,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  nextDueOdometer?: number;

  @ApiPropertyOptional({
    description: 'Whether the schedule is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Use 5W-30 fully synthetic oil',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

