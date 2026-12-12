import type { CaptureDateFormat } from './csv-profile';
import type { NotificationRule } from './notification-rules';
import { normalizeText } from './notification-rules';
import { parseMovementAmount } from './parse-amount';
import { parseMovementDate } from './parse-date';

export function parseNotificationAmount(
  raw: string | undefined,
  format: string
): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[A-Za-z$€£]/g, '').replace(/\s+/g, '').trim();
  if (!cleaned) return null;
  const separator =
    format === 'comma_decimal' ? ',' : format === 'dot_decimal' ? '.' : 'auto';
  return parseMovementAmount(cleaned, separator).amount;
}

export function parseNotificationDate(
  raw: string | undefined,
  format: string,
  postedAt: number
): string | null {
  if (!raw) return null;
  const text = normalizeText(raw);
  if (!text) return null;

  const withYear = /^\d{1,2}\/\d{1,2}$/.test(text)
    ? `${text}/${new Date(postedAt).getUTCFullYear()}`
    : text;

  const resolved: CaptureDateFormat =
    format === 'DD/MM'
      ? 'DD/MM/YYYY'
      : format === 'MM/DD'
        ? 'MM/DD/YYYY'
        : (format as CaptureDateFormat);

  return parseMovementDate(withYear, resolved);
}

export function parseNotificationDirection(
  rule: NotificationRule,
  groups: Record<string, string>
): 'INCOME' | 'EXPENSE' | null {
  const raw = normalizeText(groups.direction ?? rule.kind ?? '');
  const income = /recib|abono|ingreso|credit|income/;
  const expense = /compra|pago|gasto|enviad|debit|expense/;

  const incomeMatch = income.test(raw);
  const expenseMatch = expense.test(raw);
  if (incomeMatch && expenseMatch) return null;

  const derived = incomeMatch
    ? 'INCOME'
    : expenseMatch
      ? 'EXPENSE'
      : null;
  if (derived && rule.expectedType && derived !== rule.expectedType) return null;
  return derived ?? rule.expectedType;
}
