-- CreateEnum
CREATE TYPE "MaintenanceCategory" AS ENUM ('ENGINE', 'BRAKES', 'TIRES', 'TRANSMISSION', 'ELECTRICAL', 'FLUIDS', 'FILTERS', 'CHAIN_DRIVE', 'GENERAL', 'OTHER');

-- CreateTable
CREATE TABLE "maintenance_templates" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "category" "MaintenanceCategory" NOT NULL,
    "vehicle_types" "VehicleType"[],
    "default_interval_km" INTEGER,
    "default_interval_days" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_maintenance_schedules" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "template_id" UUID,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "MaintenanceCategory" NOT NULL,
    "interval_km" INTEGER,
    "interval_days" INTEGER,
    "last_service_date" TIMESTAMP(3),
    "last_service_odometer" INTEGER,
    "next_due_date" TIMESTAMP(3),
    "next_due_odometer" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_maintenance_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_history" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "schedule_id" UUID,
    "user_id" UUID NOT NULL,
    "service_name" TEXT NOT NULL,
    "category" "MaintenanceCategory" NOT NULL,
    "service_date" TIMESTAMP(3) NOT NULL,
    "odometer_at_service" INTEGER NOT NULL,
    "cost" DECIMAL(10,2),
    "currency" TEXT,
    "service_provider" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_templates_slug_key" ON "maintenance_templates"("slug");

-- CreateIndex
CREATE INDEX "maintenance_templates_is_active_idx" ON "maintenance_templates"("is_active");

-- CreateIndex
CREATE INDEX "maintenance_templates_category_idx" ON "maintenance_templates"("category");

-- CreateIndex
CREATE INDEX "vehicle_maintenance_schedules_vehicle_id_idx" ON "vehicle_maintenance_schedules"("vehicle_id");

-- CreateIndex
CREATE INDEX "vehicle_maintenance_schedules_vehicle_id_is_active_idx" ON "vehicle_maintenance_schedules"("vehicle_id", "is_active");

-- CreateIndex
CREATE INDEX "vehicle_maintenance_schedules_template_id_idx" ON "vehicle_maintenance_schedules"("template_id");

-- CreateIndex
CREATE INDEX "vehicle_maintenance_schedules_next_due_date_idx" ON "vehicle_maintenance_schedules"("next_due_date");

-- CreateIndex
CREATE INDEX "service_history_vehicle_id_idx" ON "service_history"("vehicle_id");

-- CreateIndex
CREATE INDEX "service_history_user_id_idx" ON "service_history"("user_id");

-- CreateIndex
CREATE INDEX "service_history_schedule_id_idx" ON "service_history"("schedule_id");

-- CreateIndex
CREATE INDEX "service_history_service_date_idx" ON "service_history"("service_date");

-- AddForeignKey
ALTER TABLE "vehicle_maintenance_schedules" ADD CONSTRAINT "vehicle_maintenance_schedules_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_maintenance_schedules" ADD CONSTRAINT "vehicle_maintenance_schedules_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "maintenance_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_history" ADD CONSTRAINT "service_history_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_history" ADD CONSTRAINT "service_history_schedule_id_fkey" FOREIGN KEY ("schedule_id") REFERENCES "vehicle_maintenance_schedules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_history" ADD CONSTRAINT "service_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
