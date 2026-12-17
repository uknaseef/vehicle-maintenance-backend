-- CreateEnum
CREATE TYPE "VehicleBodyType" AS ENUM ('SEDAN', 'SUV', 'HATCHBACK', 'COUPE', 'CONVERTIBLE', 'WAGON', 'MPV', 'PICKUP', 'VAN', 'BIKE', 'SCOOTER', 'CRUISER', 'SPORTS_BIKE', 'MOPED', 'OTHER');

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "body_type" "VehicleBodyType";
