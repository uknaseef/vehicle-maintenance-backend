import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DistanceUnit } from '@prisma/client';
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

function createInMemoryPrisma(): Record<string, unknown> {
  const users = new Map<string, StoredUser>();
  const prefs = new Map<string, StoredPreference>();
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
});
