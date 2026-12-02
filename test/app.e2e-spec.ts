import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DistanceUnit, FuelType, VehicleType } from '@prisma/client';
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

interface StoredPreference {
  id: string;
  userId: string;
  distanceUnit: DistanceUnit;
  currency: string;
  reminderDaysBefore: number;
  reminderDistanceBefore: number;
  pushNotificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredVehicleBrand {
  id: string;
  name: string;
  slug: string;
  vehicleTypes: VehicleType[];
  logoUrl: string | null;
  isActive: boolean;
}

interface StoredVehicleModel {
  id: string;
  brandId: string;
  name: string;
  vehicleType: VehicleType;
  isActive: boolean;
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
  fuelType: FuelType | null;
  currentOdometer: number;
  odometerUpdatedAt: Date | null;
  purchaseDate: Date | null;
  notes: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function createInMemoryPrisma(): Record<string, unknown> {
  const users = new Map<string, StoredUser>();
  const prefs = new Map<string, StoredPreference>();
  const brands: StoredVehicleBrand[] = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      name: 'Honda',
      slug: 'honda',
      vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
      logoUrl: null,
      isActive: true,
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      name: 'Toyota',
      slug: 'toyota',
      vehicleTypes: [VehicleType.CAR],
      logoUrl: null,
      isActive: true,
    },
  ];
  const models: StoredVehicleModel[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      brandId: '20000000-0000-4000-8000-000000000001',
      name: 'Civic',
      vehicleType: VehicleType.CAR,
      isActive: true,
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      brandId: '20000000-0000-4000-8000-000000000001',
      name: 'CB350',
      vehicleType: VehicleType.BIKE,
      isActive: true,
    },
  ];
  const vehicles = new Map<string, StoredVehicle>();
  let idCounter = 1;

  return {
    $connect: async () => Promise.resolve(),
    $disconnect: async () => Promise.resolve(),
    $queryRaw: async () => Promise.resolve([{ '?column?': 1 }]),
    user: {
      findUnique: async ({
        where,
        select,
      }: {
        where: { id?: string; email?: string };
        select?: Record<string, boolean>;
      }) => {
        const found = [...users.values()].find(
          (u) =>
            (where.id && u.id === where.id) ||
            (where.email && u.email === where.email),
        );
        if (!found) return null;
        if (!select) return found;
        const out: Record<string, unknown> = {};
        for (const [key, enabled] of Object.entries(select)) {
          if (!enabled) continue;
          if (key === 'preferences') {
            out.preferences = prefs.get(found.id) ?? null;
          } else {
            out[key] = found[key as keyof StoredUser];
          }
        }
        return out;
      },
      create: async ({
        data,
      }: {
        data: {
          email: string;
          passwordHash: string;
          fullName: string;
          phoneNumber?: string;
        };
      }) => {
        const now = new Date();
        const id = `00000000-0000-0000-0000-00000000000${idCounter++}`;
        const user: StoredUser = {
          id,
          email: data.email,
          passwordHash: data.passwordHash,
          fullName: data.fullName,
          phoneNumber: data.phoneNumber ?? null,
          refreshTokenHash: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };
        users.set(id, user);
        prefs.set(id, {
          id: `10000000-0000-0000-0000-00000000000${idCounter}`,
          userId: id,
          distanceUnit: DistanceUnit.KM,
          currency: 'USD',
          reminderDaysBefore: 7,
          reminderDistanceBefore: 500,
          pushNotificationsEnabled: true,
          emailNotificationsEnabled: true,
          createdAt: now,
          updatedAt: now,
        });
        return user;
      },
      update: async ({
        where,
        data,
        select,
      }: {
        where: { id: string };
        data: Partial<StoredUser>;
        select?: Record<string, boolean>;
      }) => {
        const found = users.get(where.id);
        if (!found) return null;
        Object.assign(found, data, { updatedAt: new Date() });
        if (!select) return found;
        const out: Record<string, unknown> = {};
        for (const [key, enabled] of Object.entries(select)) {
          if (!enabled) continue;
          if (key === 'preferences') {
            out.preferences = prefs.get(found.id) ?? null;
          } else {
            out[key] = found[key as keyof StoredUser];
          }
        }
        return out;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; refreshTokenHash?: { not: null } };
        data: Partial<StoredUser>;
      }) => {
        const found = users.get(where.id);
        if (!found) return { count: 0 };
        if (where.refreshTokenHash && found.refreshTokenHash === null) {
          return { count: 0 };
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return { count: 1 };
      },
    },
    userPreference: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { userId: string };
        update: Partial<StoredPreference>;
        create: Partial<StoredPreference> & { userId: string };
      }) => {
        const existing = prefs.get(where.userId);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const now = new Date();
        const created: StoredPreference = {
          id: `10000000-0000-0000-0000-00000000000${idCounter++}`,
          userId: create.userId,
          distanceUnit: create.distanceUnit ?? DistanceUnit.KM,
          currency: create.currency ?? 'USD',
          reminderDaysBefore: create.reminderDaysBefore ?? 7,
          reminderDistanceBefore: create.reminderDistanceBefore ?? 500,
          pushNotificationsEnabled: create.pushNotificationsEnabled ?? true,
          emailNotificationsEnabled: create.emailNotificationsEnabled ?? true,
          createdAt: now,
          updatedAt: now,
        };
        prefs.set(where.userId, created);
        return created;
      },
    },
    vehicleBrand: {
      findMany: async ({
        where,
      }: {
        where?: {
          isActive?: boolean;
          vehicleTypes?: { has: VehicleType };
          name?: { contains: string };
        };
      }) => {
        return brands.filter((b) => {
          if (where?.isActive !== undefined && b.isActive !== where.isActive) {
            return false;
          }
          if (
            where?.vehicleTypes?.has &&
            !b.vehicleTypes.includes(where.vehicleTypes.has)
          ) {
            return false;
          }
          if (
            where?.name?.contains &&
            !b.name.toLowerCase().includes(where.name.contains.toLowerCase())
          ) {
            return false;
          }
          return true;
        });
      },
      findFirst: async ({
        where,
      }: {
        where: { id?: string; isActive?: boolean };
      }) => {
        return (
          brands.find(
            (b) =>
              (!where.id || b.id === where.id) &&
              (where.isActive === undefined || b.isActive === where.isActive),
          ) ?? null
        );
      },
    },
    vehicleModel: {
      findMany: async ({
        where,
      }: {
        where?: {
          isActive?: boolean;
          brandId?: string;
          vehicleType?: VehicleType;
          name?: { contains: string };
        };
      }) => {
        return models
          .filter((m) => {
            if (
              where?.isActive !== undefined &&
              m.isActive !== where.isActive
            ) {
              return false;
            }
            if (where?.brandId && m.brandId !== where.brandId) {
              return false;
            }
            if (where?.vehicleType && m.vehicleType !== where.vehicleType) {
              return false;
            }
            if (
              where?.name?.contains &&
              !m.name.toLowerCase().includes(where.name.contains.toLowerCase())
            ) {
              return false;
            }
            return true;
          })
          .map((m) => {
            const brand = brands.find((b) => b.id === m.brandId)!;
            return {
              ...m,
              brand: { id: brand.id, name: brand.name, slug: brand.slug },
            };
          });
      },
      findFirst: async ({
        where,
      }: {
        where: { id?: string; isActive?: boolean };
      }) => {
        const model = models.find(
          (m) =>
            (!where.id || m.id === where.id) &&
            (where.isActive === undefined || m.isActive === where.isActive),
        );
        if (!model) return null;
        const brand = brands.find((b) => b.id === model.brandId)!;
        return { ...model, brand };
      },
    },
    vehicle: {
      create: async ({
        data,
      }: {
        data: Partial<StoredVehicle> & {
          userId: string;
          vehicleType: VehicleType;
          brandName: string;
          modelName: string;
        };
      }) => {
        const now = new Date();
        const id = `40000000-0000-4000-8000-00000000000${idCounter++}`;
        const created: StoredVehicle = {
          id,
          userId: data.userId,
          vehicleType: data.vehicleType,
          brandId: data.brandId ?? null,
          modelId: data.modelId ?? null,
          brandName: data.brandName,
          modelName: data.modelName,
          isCustomBrandModel: data.isCustomBrandModel ?? false,
          nickname: data.nickname ?? null,
          year: data.year ?? null,
          registrationNumber: data.registrationNumber ?? null,
          vin: data.vin ?? null,
          color: data.color ?? null,
          fuelType: data.fuelType ?? null,
          currentOdometer: data.currentOdometer ?? 0,
          odometerUpdatedAt: data.odometerUpdatedAt ?? null,
          purchaseDate: data.purchaseDate ?? null,
          notes: data.notes ?? null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        vehicles.set(id, created);
        return created;
      },
      findMany: async ({
        where,
      }: {
        where: {
          userId: string;
          deletedAt: null;
          vehicleType?: VehicleType;
        };
      }) => {
        return [...vehicles.values()].filter(
          (v) =>
            v.userId === where.userId &&
            v.deletedAt === null &&
            (!where.vehicleType || v.vehicleType === where.vehicleType),
        );
      },
      findFirst: async ({
        where,
      }: {
        where: { id: string; deletedAt: null };
      }) => {
        const v = vehicles.get(where.id);
        if (!v || v.deletedAt !== null) return null;
        return v;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredVehicle>;
      }) => {
        const v = vehicles.get(where.id);
        if (!v) return null;
        Object.assign(v, data, { updatedAt: new Date() });
        return v;
      },
    },
  };
}

describe('Phase 1 Backend (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken = '';
  let refreshToken = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(createInMemoryPrisma())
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

  it('GET / returns Hello World!', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /health returns ok and connected database status', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    const body = res.body as { status: string; database: string };
    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
  });

  it('POST /auth/register rejects invalid payload', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'not-an-email', password: '123' })
      .expect(400);
  });

  it('POST /auth/register creates user and returns tokens', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'driver@example.com',
        password: 'Password123!',
        fullName: 'Alex Driver',
      })
      .expect(201);

    const body = res.body as {
      accessToken: string;
      refreshToken: string;
      user: { email: string; passwordHash?: string };
    };
    expect(body.accessToken).toBeTruthy();
    expect(body.refreshToken).toBeTruthy();
    expect(body.user.email).toBe('driver@example.com');
    expect(body.user.passwordHash).toBeUndefined();

    accessToken = body.accessToken;
    refreshToken = body.refreshToken;
  });

  it('GET /users/me requires authentication', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401);
  });

  it('GET /users/me and PATCH /users/me work with valid access token', async () => {
    const getRes = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect((getRes.body as { email: string }).email).toBe('driver@example.com');

    const patchRes = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fullName: 'Alex Updated' })
      .expect(200);

    expect((patchRes.body as { fullName: string }).fullName).toBe(
      'Alex Updated',
    );
  });

  it('PATCH /users/me/preferences updates preferences', async () => {
    const res = await request(app.getHttpServer())
      .patch('/users/me/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ distanceUnit: 'MILES', currency: 'eur' })
      .expect(200);

    const body = res.body as { distanceUnit: string; currency: string };
    expect(body.distanceUnit).toBe('MILES');
    expect(body.currency).toBe('EUR');
  });

  it('POST /auth/refresh rotates tokens and POST /auth/logout revokes refresh token', async () => {
    const refreshRes = await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Authorization', `Bearer ${refreshToken}`)
      .expect(200);

    const refreshed = refreshRes.body as {
      accessToken: string;
      refreshToken: string;
    };
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).toBeTruthy();

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${refreshed.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Authorization', `Bearer ${refreshed.refreshToken}`)
      .expect(401);
  });

  it('GET /vehicle-catalog/brands and /vehicle-catalog/models filter catalog items', async () => {
    const brandsRes = await request(app.getHttpServer())
      .get('/vehicle-catalog/brands?vehicleType=BIKE')
      .expect(200);

    const brandsBody = brandsRes.body as Array<{ name: string }>;
    expect(brandsBody).toHaveLength(1);
    expect(brandsBody[0]?.name).toBe('Honda');

    const modelsRes = await request(app.getHttpServer())
      .get(
        '/vehicle-catalog/models?brandId=20000000-0000-4000-8000-000000000001&vehicleType=BIKE',
      )
      .expect(200);

    const modelsBody = modelsRes.body as Array<{ name: string }>;
    expect(modelsBody).toHaveLength(1);
    expect(modelsBody[0]?.name).toBe('CB350');
  });

  it('supports full Phase 2 vehicle CRUD, odometer updates, ownership checks, and soft delete', async () => {
    const otherUserRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'other-driver@example.com',
        password: 'Password123!',
        fullName: 'Other Driver',
      })
      .expect(201);
    const otherToken = (otherUserRes.body as { accessToken: string })
      .accessToken;

    await request(app.getHttpServer()).get('/vehicles').expect(401);

    const createCatalogRes = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        vehicleType: 'CAR',
        brandId: '20000000-0000-4000-8000-000000000001',
        modelId: '30000000-0000-4000-8000-000000000001',
        nickname: 'Civic Daily',
        year: 2023,
        currentOdometer: 1000,
      })
      .expect(201);

    const catalogVehicle = createCatalogRes.body as {
      id: string;
      brandName: string;
      modelName: string;
      isCustomBrandModel: boolean;
    };
    expect(catalogVehicle.brandName).toBe('Honda');
    expect(catalogVehicle.modelName).toBe('Civic');
    expect(catalogVehicle.isCustomBrandModel).toBe(false);

    const createManualRes = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        vehicleType: 'BIKE',
        brandName: 'Triumph',
        modelName: 'Speed 400',
        currentOdometer: 500,
      })
      .expect(201);

    const manualVehicle = createManualRes.body as {
      id: string;
      isCustomBrandModel: boolean;
    };
    expect(manualVehicle.isCustomBrandModel).toBe(true);

    const listRes = await request(app.getHttpServer())
      .get('/vehicles')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect((listRes.body as unknown[]).length).toBe(2);

    await request(app.getHttpServer())
      .get(`/vehicles/${catalogVehicle.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/vehicles/${catalogVehicle.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nickname: 'Civic Updated', color: 'Black' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/vehicles/${catalogVehicle.id}/odometer`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ odometer: 900 })
      .expect(400);

    const odoRes = await request(app.getHttpServer())
      .patch(`/vehicles/${catalogVehicle.id}/odometer`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ odometer: 1500 })
      .expect(200);
    expect((odoRes.body as { currentOdometer: number }).currentOdometer).toBe(
      1500,
    );

    await request(app.getHttpServer())
      .delete(`/vehicles/${catalogVehicle.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/vehicles/${catalogVehicle.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });
});
