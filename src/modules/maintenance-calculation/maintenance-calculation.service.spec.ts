import { describe, expect, it } from 'vitest';
import { MaintenanceCalculationService } from './maintenance-calculation.service.js';
import { MaintenanceStatus } from './maintenance-calculation.types.js';

describe('MaintenanceCalculationService', () => {
  const service = new MaintenanceCalculationService();

  it('calculates nextDueOdometer and nextDueDate from intervals and baselines', () => {
    const baseDate = new Date('2026-01-01T10:00:00.000Z');
    const result = service.calculateNextDue({
      intervalKm: 5000,
      intervalDays: 180,
      baseOdometer: 12000,
      baseDate,
    });

    expect(result.nextDueOdometer).toBe(17000);
    expect(result.nextDueDate?.toISOString()).toBe('2026-06-30T10:00:00.000Z');
  });

  it('supports km-only and date-only intervals', () => {
    const kmOnly = service.calculateNextDue({
      intervalKm: 3000,
      intervalDays: null,
      baseOdometer: 1000,
    });
    expect(kmOnly.nextDueOdometer).toBe(4000);
    expect(kmOnly.nextDueDate).toBeNull();

    const dateOnly = service.calculateNextDue({
      intervalKm: null,
      intervalDays: 30,
      baseDate: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(dateOnly.nextDueOdometer).toBeNull();
    expect(dateOnly.nextDueDate?.toISOString()).toBe(
      '2026-03-31T00:00:00.000Z',
    );
  });

  it('returns UPCOMING when both remainingKm and remainingDays exceed thresholds', () => {
    const result = service.evaluateSchedule({
      currentOdometer: 10000,
      nextDueOdometer: 12000,
      nextDueDate: new Date('2026-12-20T00:00:00.000Z'),
      reminderDistanceBefore: 500,
      reminderDaysBefore: 7,
      now: new Date('2026-12-01T12:00:00.000Z'),
    });

    expect(result.remainingKm).toBe(2000);
    expect(result.remainingDays).toBe(19);
    expect(result.status).toBe(MaintenanceStatus.UPCOMING);
  });

  it('returns DUE_SOON when within distance or day threshold', () => {
    const dueSoonByKm = service.evaluateSchedule({
      currentOdometer: 11600,
      nextDueOdometer: 12000,
      nextDueDate: new Date('2026-12-25T00:00:00.000Z'),
      reminderDistanceBefore: 500,
      reminderDaysBefore: 7,
      now: new Date('2026-12-01T00:00:00.000Z'),
    });
    expect(dueSoonByKm.remainingKm).toBe(400);
    expect(dueSoonByKm.status).toBe(MaintenanceStatus.DUE_SOON);

    const dueSoonByDate = service.evaluateSchedule({
      currentOdometer: 10000,
      nextDueOdometer: 15000,
      nextDueDate: new Date('2026-12-05T00:00:00.000Z'),
      reminderDistanceBefore: 500,
      reminderDaysBefore: 7,
      now: new Date('2026-12-01T00:00:00.000Z'),
    });
    expect(dueSoonByDate.remainingDays).toBe(4);
    expect(dueSoonByDate.status).toBe(MaintenanceStatus.DUE_SOON);
  });

  it('returns OVERDUE when remainingKm <= 0 or remainingDays <= 0', () => {
    const overdueByKm = service.evaluateSchedule({
      currentOdometer: 12100,
      nextDueOdometer: 12000,
      nextDueDate: new Date('2026-12-20T00:00:00.000Z'),
      now: new Date('2026-12-01T00:00:00.000Z'),
    });
    expect(overdueByKm.remainingKm).toBe(-100);
    expect(overdueByKm.status).toBe(MaintenanceStatus.OVERDUE);

    const overdueByDate = service.evaluateSchedule({
      currentOdometer: 10000,
      nextDueOdometer: 15000,
      nextDueDate: new Date('2026-11-30T00:00:00.000Z'),
      now: new Date('2026-12-01T00:00:00.000Z'),
    });
    expect(overdueByDate.remainingDays).toBe(-1);
    expect(overdueByDate.status).toBe(MaintenanceStatus.OVERDUE);
  });
});

