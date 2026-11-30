import { Injectable, NotFoundException } from '@nestjs/common';
import type { UserPreference } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UpdatePreferencesDto } from './dto/update-preferences.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

export interface UserProfileResponse {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  preferences: UserPreference | null;
}

const USER_PROFILE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phoneNumber: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  preferences: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserProfileResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
        ...(dto.phoneNumber !== undefined
          ? { phoneNumber: dto.phoneNumber }
          : {}),
      },
      select: USER_PROFILE_SELECT,
    });
  }

  async getPreferences(userId: string): Promise<UserPreference> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async updatePreferences(
    userId: string,
    dto: UpdatePreferencesDto,
  ): Promise<UserPreference> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData = {
      ...(dto.distanceUnit !== undefined
        ? { distanceUnit: dto.distanceUnit }
        : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
      ...(dto.reminderDaysBefore !== undefined
        ? { reminderDaysBefore: dto.reminderDaysBefore }
        : {}),
      ...(dto.reminderDistanceBefore !== undefined
        ? { reminderDistanceBefore: dto.reminderDistanceBefore }
        : {}),
      ...(dto.pushNotificationsEnabled !== undefined
        ? { pushNotificationsEnabled: dto.pushNotificationsEnabled }
        : {}),
      ...(dto.emailNotificationsEnabled !== undefined
        ? { emailNotificationsEnabled: dto.emailNotificationsEnabled }
        : {}),
    };

    return this.prisma.userPreference.upsert({
      where: { userId },
      update: updateData,
      create: {
        userId,
        ...updateData,
      },
    });
  }
}

