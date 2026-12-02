import { Injectable } from '@nestjs/common';
import {
  type CalculatedNextDue,
  type CalculateNextDueInput,
  type EvaluatedScheduleMetrics,
  type EvaluateScheduleInput,
  MaintenanceStatus,
} from './maintenance-calculation.types.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_REMINDER_DAYS_BEFORE = 7;
const DEFAULT_REMINDER_DISTANCE_BEFORE = 500;

@Injectable()
export class MaintenanceCalculationService {
  addUtcDays(date: Date, days: number): Date {
    const result = new Date(date.getTime());
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }

  calculateRemainingUtcDays(dueDate: Date, now: Date = new Date()): number {
    const dueUtcMidnight = Date.UTC(
      dueDate.getUTCFullYear(),
      dueDate.getUTCMonth(),
      dueDate.getUTCDate(),
    );
    const nowUtcMidnight = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );

    return Math.round((dueUtcMidnight - nowUtcMidnight) / MS_PER_DAY);
  }

  calculateNextDue(input: CalculateNextDueInput): CalculatedNextDue {
    const now = input.now ?? new Date();

    let nextDueOdometer: number | null = null;
    if (input.explicitNextDueOdometer !== undefined) {
      nextDueOdometer = input.explicitNextDueOdometer;
    } else if (input.intervalKm !== null) {
      nextDueOdometer = (input.baseOdometer ?? 0) + input.intervalKm;
    }

    let nextDueDate: Date | null = null;
    if (input.explicitNextDueDate !== undefined) {
      nextDueDate = input.explicitNextDueDate;
    } else if (input.intervalDays !== null) {
      nextDueDate = this.addUtcDays(input.baseDate ?? now, input.intervalDays);
    }

    return { nextDueOdometer, nextDueDate };
  }

  evaluateSchedule(input: EvaluateScheduleInput): EvaluatedScheduleMetrics {
    const now = input.now ?? new Date();
    const reminderDaysBefore =
      input.reminderDaysBefore ?? DEFAULT_REMINDER_DAYS_BEFORE;
    const reminderDistanceBefore =
      input.reminderDistanceBefore ?? DEFAULT_REMINDER_DISTANCE_BEFORE;

    const remainingKm =
      input.nextDueOdometer !== null
        ? input.nextDueOdometer - input.currentOdometer
        : null;

    const remainingDays =
      input.nextDueDate !== null
        ? this.calculateRemainingUtcDays(input.nextDueDate, now)
        : null;

    const status = this.determineStatus({
      remainingKm,
      remainingDays,
      reminderDistanceBefore,
      reminderDaysBefore,
    });

    return {
      remainingKm,
      remainingDays,
      status,
    };
  }

  private determineStatus(params: {
    remainingKm: number | null;
    remainingDays: number | null;
    reminderDistanceBefore: number;
    reminderDaysBefore: number;
  }): MaintenanceStatus {
    const isOverdueByKm =
      params.remainingKm !== null && params.remainingKm <= 0;
    const isOverdueByDate =
      params.remainingDays !== null && params.remainingDays <= 0;

    if (isOverdueByKm || isOverdueByDate) {
      return MaintenanceStatus.OVERDUE;
    }

    const isDueSoonByKm =
      params.remainingKm !== null &&
      params.remainingKm <= params.reminderDistanceBefore;
    const isDueSoonByDate =
      params.remainingDays !== null &&
      params.remainingDays <= params.reminderDaysBefore;

    if (isDueSoonByKm || isDueSoonByDate) {
      return MaintenanceStatus.DUE_SOON;
    }

    return MaintenanceStatus.UPCOMING;
  }
}

