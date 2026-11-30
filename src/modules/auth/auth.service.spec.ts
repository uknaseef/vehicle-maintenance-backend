import { createHash } from 'node:crypto';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let authService: AuthService;

  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  const mockJwtService = {
    signAsync: vi.fn(),
  };

  const mockConfigService = {
    getOrThrow: vi.fn((key: string) => {
      const values: Record<string, string> = {
        JWT_ACCESS_SECRET: 'test-access-secret-at-least-32-chars',
        JWT_ACCESS_EXPIRES_IN: '15m',
        JWT_REFRESH_SECRET: 'test-refresh-secret-at-least-32-chars',
        JWT_REFRESH_EXPIRES_IN: '7d',
      };
      return values[key];
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('creates a new user and returns sanitized user with tokens', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'driver@example.com',
        passwordHash: 'hashed-password',
        fullName: 'Alex Driver',
        phoneNumber: null,
        refreshTokenHash: null,
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      });
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      mockPrisma.user.update.mockResolvedValue({});

      const result = await authService.register({
        email: 'driver@example.com',
        password: 'Password123!',
        fullName: 'Alex Driver',
      });

      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(result.user.email).toBe('driver@example.com');
      expect('passwordHash' in result.user).toBe(false);
      expect('refreshTokenHash' in result.user).toBe(false);
      expect(mockPrisma.user.update).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictException when email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });

      await expect(
        authService.register({
          email: 'driver@example.com',
          password: 'Password123!',
          fullName: 'Alex Driver',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns tokens for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'driver@example.com',
        passwordHash,
        fullName: 'Alex Driver',
        phoneNumber: null,
        refreshTokenHash: null,
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      });
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      mockPrisma.user.update.mockResolvedValue({});

      const result = await authService.login({
        email: 'driver@example.com',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
    });

    it('throws UnauthorizedException for invalid password', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'driver@example.com',
        passwordHash,
        isActive: true,
      });

      await expect(
        authService.login({
          email: 'driver@example.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshTokens', () => {
    it('rotates tokens when refresh token matches stored hash', async () => {
      const tokenDigest = createHash('sha256')
        .update('valid-refresh-token')
        .digest('hex');
      const refreshTokenHash = await bcrypt.hash(tokenDigest, 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'driver@example.com',
        passwordHash: 'hashed',
        fullName: 'Alex Driver',
        phoneNumber: null,
        refreshTokenHash,
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      });
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');
      mockPrisma.user.update.mockResolvedValue({});

      const result = await authService.refreshTokens(
        'user-1',
        'valid-refresh-token',
      );

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
    });

    it('throws UnauthorizedException when refresh token is revoked', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'driver@example.com',
        refreshTokenHash: null,
        isActive: true,
      });

      await expect(
        authService.refreshTokens('user-1', 'any-token'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('clears refreshTokenHash for user', async () => {
      mockPrisma.user.updateMany.mockResolvedValue({ count: 1 });

      const result = await authService.logout('user-1');

      expect(result).toEqual({ message: 'Logged out successfully' });
      expect(mockPrisma.user.updateMany).toHaveBeenCalledWith({
        where: { id: 'user-1', refreshTokenHash: { not: null } },
        data: { refreshTokenHash: null },
      });
    });
  });
});

