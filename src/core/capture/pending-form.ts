import type {
  CapturedMovement,
  CapturedMovementType,
} from '../models/capturedMovement';
import type { CategoryRule } from '../services/category-rules';
import { suggestCategory } from '../services/category-rules';
import { localDateKeyFromIso } from '../services/transactionDate';

export interface PendingFormValues {
  amount: string;
  type: CapturedMovementType | '';
  date: string;
  description: string;
}

export interface PendingReviewState {
  amount: boolean;
  type: boolean;
  date: boolean;
}

function toDateKey(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : localDateKeyFromIso(value);
}

export function createPendingFormValues(
  pending: CapturedMovement,
  formatAmount: (amount: number) => string
): PendingFormValues {
  const description = pending.description ?? '';

  return {
    amount: pending.amount == null ? '' : formatAmount(pending.amount),
    type: pending.type ?? '',
    date: pending.date ? toDateKey(pending.date) : '',
    description,
  };
}

export function createReviewedState(
  values: PendingFormValues,
  needsReview: boolean
): PendingReviewState {
  if (!needsReview) return { amount: true, type: true, date: true };
  return {
    amount: values.amount.trim().length > 0,
    type: values.type === 'INCOME' || values.type === 'EXPENSE',
    date: false,
  };
}

export function resolvePendingCategoryId(
  selectedCategoryId: string,
  description: string,
  type: CapturedMovementType | '',
  rules: readonly CategoryRule[]
): string {
  if (selectedCategoryId) return selectedCategoryId;
  if (!description || (type !== 'INCOME' && type !== 'EXPENSE')) return '';
  return suggestCategory(description, rules, type)?.categoryId ?? '';
}

export function canConfirmPending(
  values: PendingFormValues,
  needsReview: boolean,
  reviewed: PendingReviewState
): boolean {
  const complete =
    values.amount.trim() !== '' &&
    (values.type === 'INCOME' || values.type === 'EXPENSE') &&
    values.date.trim() !== '';

  if (!complete) return false;
  if (!needsReview) return true;
  return reviewed.amount && reviewed.type && reviewed.date;
}
