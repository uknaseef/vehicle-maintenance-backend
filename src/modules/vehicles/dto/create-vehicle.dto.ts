import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FuelType, VehicleBodyType, VehicleType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({
    enum: VehicleType,
    description: 'Type of vehicle (CAR or BIKE)',
    example: VehicleType.CAR,
  })
  @IsEnum(VehicleType)
  vehicleType!: VehicleType;

  @ApiPropertyOptional({
    enum: VehicleBodyType,
    description:
      'Vehicle body / category type (e.g., SEDAN, SUV, HATCHBACK for CAR; BIKE, SCOOTER for BIKE)',
    example: VehicleBodyType.SUV,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(VehicleBodyType)
  bodyType?: VehicleBodyType;

  @ApiPropertyOptional({
    description:
      'Catalog brand UUID (optional when entering brandName manually)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiPropertyOptional({
    description:
      'Catalog model UUID (optional when entering modelName manually)',
    example: '660e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  modelId?: string;

  @ApiPropertyOptional({
    description: 'Manual brand name (required if brandId is not provided)',
    example: 'Toyota',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  brandName?: string;

  @ApiPropertyOptional({
    description: 'Manual model name (required if modelId is not provided)',
    example: 'Corolla',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  modelName?: string;

  @ApiPropertyOptional({
    description: 'Custom nickname for the vehicle',
    example: 'Daily Commuter',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nickname?: string;

  @ApiPropertyOptional({
    description: 'Manufacturing year',
    example: 2022,
    minimum: 1900,
    maximum: 2100,
  })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({
    description: 'License plate / registration number',
    example: 'MH-12-AB-1234',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  registrationNumber?: string;

  @ApiPropertyOptional({
    description: 'Vehicle Identification Number (VIN / Chassis number)',
    example: '1HGCM82633A004352',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  vin?: string;

  @ApiPropertyOptional({
    description: 'Vehicle exterior color',
    example: 'Midnight Blue',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  color?: string;

  @ApiPropertyOptional({
    enum: FuelType,
    description: 'Fuel / powertrain type',
    example: FuelType.PETROL,
  })
  @IsOptional()
  @IsEnum(FuelType)
  fuelType?: FuelType;

  @ApiPropertyOptional({
    description: 'Initial odometer reading',
    example: 12500,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentOdometer?: number;

  @ApiPropertyOptional({
    description: 'Purchase date in ISO 8601 format',
    example: '2022-05-15T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the vehicle',
    example: 'Extended warranty active until 2027',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  notes?: string;
}
