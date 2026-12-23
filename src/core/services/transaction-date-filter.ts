import { parseLedgerDate } from '@/core/utils/ledger-date';

export interface DateRangeFilter {
  start: Date;
  end?: Date;
}

function startOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

function endOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + 1).getTime() - 1;
}

export function isDateInRange(value: string, range: DateRangeFilter | null): boolean {
  if (!range) return true;

  const date = parseLedgerDate(value);
  if (!date) return false;

  const end = range.end && range.end.getTime() >= range.start.getTime() ? range.end : range.start;
  const time = date.getTime();
  return time >= startOfDay(range.start) && time <= endOfDay(end);
}

export function filterTransactionsByDateRange<T extends { date: string }>(
  transactions: readonly T[],
  range: DateRangeFilter | null
): T[] {
  if (!range) return transactions.slice();
  return transactions.filter((transaction) => isDateInRange(transaction.date, range));
}

export function filterTransactionsByCategory<
  T extends { splits?: readonly { categoryId?: string }[] },
>(transactions: readonly T[], categoryId: string | null): T[] {
  if (!categoryId) return transactions.slice();
  return transactions.filter((transaction) =>
    transaction.splits?.some((split) => split.categoryId === categoryId)
  );
}

export interface CategoryFilterOption {
  id: string;
  name: string;
  count: number;
  type: 'INCOME' | 'EXPENSE';
}

/**
 * Categorías presentes en los movimientos, en orden de primera aparición,
 * con su conteo de movimientos (un movimiento cuenta una vez por categoría
 * aunque la repita en varios splits).
 */
export function getCategoryFilterOptions<
  T extends {
    type?: string;
    splits?: readonly { categoryId?: string; categoryName?: string | null }[];
  },
>(transactions: readonly T[]): CategoryFilterOption[] {
  const byId = new Map<string, CategoryFilterOption>();

  for (const transaction of transactions) {
    if (transaction.type === 'TRANSFER') continue;
    const seenInTransaction = new Set<string>();
    for (const split of transaction.splits ?? []) {
      if (!split.categoryId || seenInTransaction.has(split.categoryId)) continue;
      seenInTransaction.add(split.categoryId);
      const existing = byId.get(split.categoryId);
      if (existing) {
        existing.count += 1;
      } else {
        byId.set(split.categoryId, {
          id: split.categoryId,
          name: split.categoryName ?? split.categoryId,
          count: 1,
          type: transaction.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
        });
      }
    }
  }

  return [...byId.values()];
}

export function formatDateRangeLabel(
  range: DateRangeFilter | null,
  locale: string
): string | null {
  if (!range) return null;

  const formatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const start = formatter.format(range.start);
  const end = range.end && range.end.getTime() >= range.start.getTime() ? range.end : null;

  return end ? `${start} – ${formatter.format(end)}` : start;
}
