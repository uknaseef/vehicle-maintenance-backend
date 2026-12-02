import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CompleteMaintenanceScheduleDto {
  @ApiProperty({
    description: 'Vehicle odometer reading when the maintenance was completed',
    example: 20150,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  odometerAtService!: number;

  @ApiPropertyOptional({
    description: 'ISO 8601 UTC date when the service was performed (defaults to now)',
    example: '2026-12-02T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  serviceDate?: string;

  @ApiPropertyOptional({
    description: 'Total cost of the maintenance service',
    example: 85.5,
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
    description: 'Name of the workshop or service provider',
    example: 'AutoCare Express',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(150)
  serviceProvider?: string;

  @ApiPropertyOptional({
    description: 'Notes about the completed service',
    example: 'Replaced oil filter and topped up windshield washer fluid',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

