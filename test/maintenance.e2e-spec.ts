import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  DistanceUnit,
  MaintenanceCategory,
  VehicleType,
} from '@prisma/client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phoneNumber: string | null;
  refreshTokenHash: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredVehicle {
  id: string;
  userId: string;
  vehicleType: VehicleType;
  brandId: string | null;
  modelId: string | null;
  brandName: string;
  modelName: string;
  isCustomBrandModel: boolean;
  nickname: string | null;
  year: number | null;
  registrationNumber: string | null;
  vin: string | null;
  color: string | null;
  fuelType: null;
  currentOdometer: number;
  odometerUpdatedAt: Date | null;
  purchaseDate: Date | null;
  notes: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredSchedule {
  id: string;
  vehicleId: string;
  templateId: string | null;
  name: string;
  description: string | null;
  category: MaintenanceCategory;
  intervalKm: number | null;
  intervalDays: number | null;
  lastServiceDate: Date | null;
  lastServiceOdometer: number | null;
  nextDueDate: Date | null;
  nextDueOdometer: number | null;
  isActive: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredServiceHistory {
  id: string;
  vehicleId: string;
  scheduleId: string | null;
  userId: string;
  serviceName: string;
  category: MaintenanceCategory;
  serviceDate: Date;
  odometerAtService: number;
  cost: { toString: () => string } | null;
  currency: string | null;
  serviceProvider: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function createPhase3InMemoryPrisma(): Record<string, unknown> {
  const users = new Map<string, StoredUser>();
  const vehicles = new Map<string, StoredVehicle>();
  const schedules = new Map<string, StoredSchedule>();
  const histories = new Map<string, StoredServiceHistory>();

  const templates = [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      name: 'Engine Oil & Filter Change',
      slug: 'engine-oil-filter-change',
      description: 'Replace engine oil and filter',
      category: MaintenanceCategory.ENGINE,
      vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
      defaultIntervalKm: 5000,
      defaultIntervalDays: 180,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      name: 'Chain Lubrication',
      slug: 'chain-lubrication',
      description: 'Lubricate drive chain',
      category: MaintenanceCategory.CHAIN_DRIVE,
      vehicleTypes: [VehicleType.BIKE],
      defaultIntervalKm: 500,
      defaultIntervalDays: 30,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const prismaMock: Record<string, unknown> = {
    $queryRaw: async () => [{ '?column?': 1 }],
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(prismaMock),
    user: {
      findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
        if (where.id) return users.get(where.id) ?? null;
        if (where.email) {
          for (const u of users.values()) {
            if (u.email === where.email) return u;
          }
        }
        return null;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const created: StoredUser = {
          id,
          email: data.email as string,
          passwordHash: data.passwordHash as string,
          fullName: data.fullName as string,
          phoneNumber: (data.phoneNumber as string) ?? null,
          refreshTokenHash: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };
        users.set(id, created);
        return created;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const existing = users.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        users.set(where.id, updated);
        return updated;
      },
    },
    userPreference: {
      findUnique: async ({ where }: { where: { userId: string } }) => ({
        id: crypto.randomUUID(),
        userId: where.userId,
        distanceUnit: DistanceUnit.KM,
        currency: 'USD',
        reminderDaysBefore: 7,
        reminderDistanceBefore: 500,
        pushNotificationsEnabled: true,
        emailNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    },
    vehicle: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const created: StoredVehicle = {
          id,
          userId: data.userId as string,
          vehicleType: data.vehicleType as VehicleType,
          brandId: null,
          modelId: null,
          brandName: data.brandName as string,
          modelName: data.modelName as string,
          isCustomBrandModel: true,
          nickname: null,
          year: null,
          registrationNumber: null,
          vin: null,
          color: null,
          fuelType: null,
          currentOdometer: (data.currentOdometer as number) ?? 0,
          odometerUpdatedAt: null,
          purchaseDate: null,
          notes: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        vehicles.set(id, created);
        return created;
      },
      findFirst: async ({
        where,
      }: {
        where: { id?: string; deletedAt?: null };
      }) => {
        const found = where.id ? vehicles.get(where.id) : undefined;
        if (!found || found.deletedAt !== null) return null;
        return found;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const existing = vehicles.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        vehicles.set(where.id, updated);
        return updated;
      },
    },
    maintenanceTemplate: {
      findMany: async ({
        where,
      }: {
        where: {
          isActive?: boolean;
          vehicleTypes?: { has: VehicleType };
          category?: MaintenanceCategory;
        };
      }) =>
        templates.filter((t) => {
          if (where.isActive !== undefined && t.isActive !== where.isActive) {
            return false;
          }
          if (
            where.vehicleTypes?.has &&
            !t.vehicleTypes.includes(where.vehicleTypes.has)
          ) {
            return false;
          }
          if (where.category && t.category !== where.category) return false;
          return true;
        }),
      findUnique: async ({ where }: { where: { id: string } }) =>
        templates.find((t) => t.id === where.id) ?? null,
    },
    vehicleMaintenanceSchedule: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const created: StoredSchedule = {
          id,
          vehicleId: data.vehicleId as string,
          templateId: (data.templateId as string | null) ?? null,
          name: data.name as string,
          description: (data.description as string | null) ?? null,
          category: data.category as MaintenanceCategory,
          intervalKm: (data.intervalKm as number | null) ?? null,
          intervalDays: (data.intervalDays as number | null) ?? null,
          lastServiceDate: (data.lastServiceDate as Date | null) ?? null,
          lastServiceOdometer: (data.lastServiceOdometer as number | null) ?? null,
          nextDueDate: (data.nextDueDate as Date | null) ?? null,
          nextDueOdometer: (data.nextDueOdometer as number | null) ?? null,
          isActive: true,
          notes: (data.notes as string | null) ?? null,
          createdAt: now,
          updatedAt: now,
        };
        schedules.set(id, created);
        return created;
      },
      findMany: async ({
        where,
      }: {
        where: {
          isActive?: boolean;
          vehicle?: { userId?: string; id?: string };
        };
      }) => {
        const result: Array<StoredSchedule & { vehicle: StoredVehicle }> = [];
        for (const s of schedules.values()) {
          const vehicle = vehicles.get(s.vehicleId);
          if (!vehicle || vehicle.deletedAt !== null) continue;
          if (where.isActive !== undefined && s.isActive !== where.isActive) {
            continue;
          }
          if (where.vehicle?.userId && vehicle.userId !== where.vehicle.userId) {
            continue;
          }
          if (where.vehicle?.id && vehicle.id !== where.vehicle.id) continue;
          result.push({ ...s, vehicle });
        }
        return result;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const s = schedules.get(where.id);
        if (!s) return null;
        const vehicle = vehicles.get(s.vehicleId)!;
        return { ...s, vehicle };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const existing = schedules.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        schedules.set(where.id, updated);
        return updated;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const existing = schedules.get(where.id)!;
        schedules.delete(where.id);
        return existing;
      },
    },
    serviceHistory: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const created: StoredServiceHistory = {
          id,
          vehicleId: data.vehicleId as string,
          scheduleId: (data.scheduleId as string | null) ?? null,
          userId: data.userId as string,
          serviceName: data.serviceName as string,
          category: data.category as MaintenanceCategory,
          serviceDate: data.serviceDate as Date,
          odometerAtService: data.odometerAtService as number,
          cost:
            data.cost !== undefined
              ? { toString: () => String(data.cost) }
              : null,
          currency: (data.currency as string | null) ?? null,
          serviceProvider: (data.serviceProvider as string | null) ?? null,
          notes: (data.notes as string | null) ?? null,
          createdAt: now,
          updatedAt: now,
        };
        histories.set(id, created);
        return created;
      },
      findMany: async ({
        where,
      }: {
        where: {
          userId: string;
          vehicle?: { id?: string };
          category?: MaintenanceCategory;
        };
      }) => {
        const result: StoredServiceHistory[] = [];
        for (const h of histories.values()) {
          const vehicle = vehicles.get(h.vehicleId);
          if (!vehicle || vehicle.deletedAt !== null) continue;
          if (h.userId !== where.userId) continue;
          if (where.vehicle?.id && h.vehicleId !== where.vehicle.id) continue;
          if (where.category && h.category !== where.category) continue;
          result.push(h);
        }
        return result;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const h = histories.get(where.id);
        if (!h) return null;
        const vehicle = vehicles.get(h.vehicleId)!;
        return { ...h, vehicle: { deletedAt: vehicle.deletedAt } };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const existing = histories.get(where.id)!;
        histories.delete(where.id);
        return existing;
      },
    },
  };

  return prismaMock;
}

describe('Phase 3 Maintenance Engine (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const prismaMock = createPhase3InMemoryPrisma();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('runs end-to-end Phase 3 templates, schedules, completion, history, and ownership checks', async () => {
    // Register owner & second user
    const ownerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'phase3-owner@example.com',
        password: 'Password123!',
        fullName: 'Phase3 Owner',
      })
      .expect(201);
    const ownerToken = ownerRes.body.accessToken as string;

    const otherRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'phase3-other@example.com',
        password: 'Password123!',
        fullName: 'Phase3 Other',
      })
      .expect(201);
    const otherToken = otherRes.body.accessToken as string;

    // 1. Templates require auth and filter by vehicleType
    await request(app.getHttpServer())
      .get('/maintenance-templates')
      .expect(401);

    const carTemplatesRes = await request(app.getHttpServer())
      .get('/maintenance-templates?vehicleType=CAR')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(carTemplatesRes.body).toHaveLength(1);
    const oilTemplateId = carTemplatesRes.body[0].id as string;

    // 2. Create a car at 10000 km
    const vehicleRes = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        vehicleType: VehicleType.CAR,
        brandName: 'Toyota',
        modelName: 'Corolla',
        currentOdometer: 10000,
      })
      .expect(201);
    const vehicleId = vehicleRes.body.id as string;

    // 3. Create schedule from template
    const scheduleRes = await request(app.getHttpServer())
      .post('/maintenance-schedules')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        vehicleId,
        templateId: oilTemplateId,
      })
      .expect(201);
    const scheduleId = scheduleRes.body.id as string;
    expect(scheduleRes.body.nextDueOdometer).toBe(15000);
    expect(scheduleRes.body.remainingKm).toBe(5000);
    expect(scheduleRes.body.status).toBe('UPCOMING');

    // 4. Ownership check by another user
    await request(app.getHttpServer())
      .get(`/maintenance-schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // 5. Update odometer to 14700 -> status becomes DUE_SOON
    await request(app.getHttpServer())
      .patch(`/vehicles/${vehicleId}/odometer`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ odometer: 14700 })
      .expect(200);

    const dueSoonRes = await request(app.getHttpServer())
      .get(`/maintenance-schedules?vehicleId=${vehicleId}&status=DUE_SOON`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(dueSoonRes.body).toHaveLength(1);
    expect(dueSoonRes.body[0].remainingKm).toBe(300);

    // 6. Complete maintenance workflow
    const completeRes = await request(app.getHttpServer())
      .post(`/maintenance-schedules/${scheduleId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        odometerAtService: 15100,
        cost: 89.99,
        serviceProvider: 'Toyota Service Center',
      })
      .expect(201);

    expect(completeRes.body.schedule.nextDueOdometer).toBe(20100);
    expect(completeRes.body.schedule.status).toBe('UPCOMING');
    expect(completeRes.body.serviceRecord.odometerAtService).toBe(15100);
    expect(completeRes.body.serviceRecord.cost).toBe('89.99');

    // 7. Verify service history & vehicle odometer updated
    const historyRes = await request(app.getHttpServer())
      .get(`/service-history?vehicleId=${vehicleId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(historyRes.body).toHaveLength(1);

    const updatedVehicleRes = await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(updatedVehicleRes.body.currentOdometer).toBe(15100);
  });
});
