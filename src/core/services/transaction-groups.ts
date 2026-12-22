import { parseLedgerDate } from '../utils/ledger-date';

export interface TransactionDateGroup<T> {
  dateKey: string;
  transactions: T[];
}

/** Día calendario local (YYYY-MM-DD) de una fecha ya parseada. */
export function calendarDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Día calendario de un movimiento. Las fechas del ledger son días locales
 * (date-only o datetime local); si no se pueden parsear, se agrupa por los
 * primeros 10 caracteres para no perder el movimiento.
 */
export function transactionDateKey(date: string): string {
  const parsed = parseLedgerDate(date);
  return parsed ? calendarDateKey(parsed) : date.slice(0, 10);
}

/**
 * Título de un grupo, estilo WhatsApp: Hoy/Ayer; nombre del día de semana
 * («Viernes») si fue hace menos de una semana; y fecha numérica corta
 * («8/12/2026») desde los siete días en adelante (y en fechas futuras).
 */
export function formatTransactionGroupTitle(
  dateKey: string,
  locale: string,
  labels: { today: string; yesterday: string }
): string {
  const parsed = parseLedgerDate(dateKey);
  if (!parsed) return dateKey;

  const today = new Date();
  const diffDays = Math.round(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())) /
      86_400_000
  );

  if (diffDays === 0) return labels.today;
  if (diffDays === 1) return labels.yesterday;
  if (diffDays >= 2 && diffDays < 7) {
    const weekday = parsed.toLocaleDateString(locale, { weekday: 'long' });
    return weekday.charAt(0).toUpperCase() + weekday.slice(1);
  }
  return parsed.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
}

/**
 * Cierre de cada día: saldo residual del movimiento más reciente de la fecha
 * (el primero de cada grupo en orden descendente), sobre el historial dado.
 */
export function getDayEndBalanceByDate<T extends { date: string; balanceAfter?: number }>(
  transactions: readonly T[]
): Map<string, number> {
  const result = new Map<string, number>();
  for (const group of groupTransactionsByDate(transactions)) {
    const balanceAfter = group.transactions[0]?.balanceAfter;
    if (balanceAfter !== undefined) {
      result.set(group.dateKey, balanceAfter);
    }
  }
  return result;
}

/**
 * Agrupa movimientos por día conservando el orden de llegada (las listas ya
 * vienen ordenadas por fecha descendente desde el repositorio).
 */
export function groupTransactionsByDate<T extends { date: string }>(
  transactions: readonly T[]
): TransactionDateGroup<T>[] {
  const groups: TransactionDateGroup<T>[] = [];
  const byKey = new Map<string, TransactionDateGroup<T>>();

  for (const transaction of transactions) {
    const dateKey = transactionDateKey(transaction.date);
    let group = byKey.get(dateKey);
    if (!group) {
      group = { dateKey, transactions: [] };
      byKey.set(dateKey, group);
      groups.push(group);
    }
    group.transactions.push(transaction);
  }

  return groups;
}
