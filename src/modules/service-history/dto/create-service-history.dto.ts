import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MaintenanceCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateServiceHistoryDto {
  @ApiProperty({
    description: 'UUID of the owned vehicle',
    example: '11111111-1111-4111-8111-111111111111',
  })
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({
    description: 'Name of the service performed',
    example: 'Brake Pad Replacement',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  serviceName!: string;

  @ApiProperty({
    enum: MaintenanceCategory,
    description: 'Maintenance category',
    example: MaintenanceCategory.BRAKES,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(MaintenanceCategory)
  category!: MaintenanceCategory;

  @ApiProperty({
    description: 'ISO 8601 UTC date when the service was performed',
    example: '2026-12-01T09:30:00.000Z',
  })
  @IsDateString()
  serviceDate!: string;

  @ApiProperty({
    description: 'Odometer reading at the time of service',
    example: 18500,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  odometerAtService!: number;

  @ApiPropertyOptional({
    description: 'Cost of the service',
    example: 140.0,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({
    description: 'Currency code (defaults to user preference currency)',
    example: 'USD',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({
    description: 'Workshop or service provider name',
    example: 'City Motors',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(150)
  serviceProvider?: string;

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Front ceramic pads installed',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

