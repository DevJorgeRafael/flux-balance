import {
  localDateFromReminderDate,
  reminderDateFromLocalDate,
} from './reminder-schedule';

export function localDateKeyFromIso(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return reminderDateFromLocalDate(new Date());
  }
  return reminderDateFromLocalDate(parsed);
}

export function isoFromLocalDateKey(value: string): string {
  const parsed = localDateFromReminderDate(value);
  return (parsed ?? new Date()).toISOString();
}

export function isTodayLocalDateKey(value: string): boolean {
  return value === reminderDateFromLocalDate(new Date());
}
