import type {
  ReminderRecurrence,
  ReminderType,
} from '../models/reminder';

export interface ReminderDraft {
  title: string;
  type: ReminderType;
  description: string;
  amount: string;
  accountId: string;
  categoryId: string;
  recurrence: ReminderRecurrence;
  startDate: string;
  time: string;
}

const REMINDER_TYPES: readonly string[] = ['INCOME', 'EXPENSE'];
const REMINDER_RECURRENCES: readonly string[] = ['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY'];
const STRING_FIELDS = [
  'title',
  'description',
  'amount',
  'accountId',
  'categoryId',
  'startDate',
  'time',
] as const;

export function parseReminderDraft(raw: string | null | undefined): ReminderDraft | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;

    const record = value as Record<string, unknown>;
    if (typeof record.type !== 'string' || !REMINDER_TYPES.includes(record.type)) {
      return null;
    }
    if (
      typeof record.recurrence !== 'string' ||
      !REMINDER_RECURRENCES.includes(record.recurrence)
    ) {
      return null;
    }
    if (!STRING_FIELDS.every((field) => typeof record[field] === 'string')) {
      return null;
    }

    return {
      title: record.title as string,
      type: record.type as ReminderType,
      description: record.description as string,
      amount: record.amount as string,
      accountId: record.accountId as string,
      categoryId: record.categoryId as string,
      recurrence: record.recurrence as ReminderRecurrence,
      startDate: record.startDate as string,
      time: record.time as string,
    };
  } catch {
    return null;
  }
}

export function serializeReminderDraft(draft: ReminderDraft): string {
  return JSON.stringify(draft);
}
