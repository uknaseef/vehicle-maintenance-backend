export enum MaintenanceStatus {
  UPCOMING = 'UPCOMING',
  DUE_SOON = 'DUE_SOON',
  OVERDUE = 'OVERDUE',
}

export interface CalculateNextDueInput {
  intervalKm: number | null;
  intervalDays: number | null;
  baseOdometer?: number | null;
  baseDate?: Date | null;
  explicitNextDueOdometer?: number | null;
  explicitNextDueDate?: Date | null;
  now?: Date;
}

export interface CalculatedNextDue {
  nextDueOdometer: number | null;
  nextDueDate: Date | null;
}

export interface EvaluateScheduleInput {
  currentOdometer: number;
  nextDueOdometer: number | null;
  nextDueDate: Date | null;
  reminderDistanceBefore?: number;
  reminderDaysBefore?: number;
  now?: Date;
}

export interface EvaluatedScheduleMetrics {
  remainingKm: number | null;
  remainingDays: number | null;
  status: MaintenanceStatus;
}

