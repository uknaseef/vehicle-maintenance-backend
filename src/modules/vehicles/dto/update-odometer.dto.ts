import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class UpdateOdometerDto {
  @ApiProperty({
    description: 'Updated odometer reading (must be >= current odometer)',
    example: 14250,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  odometer!: number;
}

