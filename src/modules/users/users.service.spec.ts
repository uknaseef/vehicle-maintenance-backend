import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DistanceUnit } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let usersService: UsersService;

  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    userPreference: {
      upsert: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    usersService = moduleRef.get(UsersService);
  });

  it('returns user profile when user exists', async () => {
    const profile = {
      id: 'user-1',
      email: 'driver@example.com',
      fullName: 'Alex Driver',
      phoneNumber: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      preferences: null,
    };
    mockPrisma.user.findUnique.mockResolvedValue(profile);

    const result = await usersService.getProfile('user-1');

    expect(result).toEqual(profile);
  });

  it('throws NotFoundException when user does not exist', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(usersService.getProfile('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates user profile fields', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
    mockPrisma.user.update.mockResolvedValue({
      id: 'user-1',
      email: 'driver@example.com',
      fullName: 'Alex Updated',
      phoneNumber: '+1234567890',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      preferences: null,
    });

    const result = await usersService.updateProfile('user-1', {
      fullName: 'Alex Updated',
      phoneNumber: '+1234567890',
    });

    expect(result.fullName).toBe('Alex Updated');
    expect(result.phoneNumber).toBe('+1234567890');
  });

  it('updates user preferences via upsert', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
    mockPrisma.userPreference.upsert.mockResolvedValue({
      id: 'pref-1',
      userId: 'user-1',
      distanceUnit: DistanceUnit.MILES,
      currency: 'EUR',
      reminderDaysBefore: 14,
      reminderDistanceBefore: 1000,
      pushNotificationsEnabled: true,
      emailNotificationsEnabled: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await usersService.updatePreferences('user-1', {
      distanceUnit: DistanceUnit.MILES,
      currency: 'EUR',
      reminderDaysBefore: 14,
      emailNotificationsEnabled: false,
    });

    expect(result.distanceUnit).toBe(DistanceUnit.MILES);
    expect(result.currency).toBe('EUR');
    expect(result.emailNotificationsEnabled).toBe(false);
  });
});

