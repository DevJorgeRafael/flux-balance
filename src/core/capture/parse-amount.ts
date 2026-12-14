import type { CapturedMovementType } from '../models/capturedMovement';
import type { CaptureDecimalSeparator } from './csv-profile';

export interface MovementAmountParse {
  amount: number | null;
  type: CapturedMovementType | null;
}

function normalizeText(value: unknown): string {
  if (value == null) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function resolveType(hint: unknown, explicitSign: boolean | null): CapturedMovementType | null {
  const text = normalizeText(hint);
  let hinted: CapturedMovementType | null = null;

  if (text) {
    if (['in', '+', 'income', 'credit', 'cred', 'abono', 'ingreso'].includes(text)) {
      hinted = 'INCOME';
    } else if (
      ['out', '-', 'expense', 'debit', 'debito', 'gasto', 'compra', 'pago'].includes(text)
    ) {
      hinted = 'EXPENSE';
    }
  }

  const signed: CapturedMovementType | null =
    explicitSign === true ? 'INCOME' : explicitSign === false ? 'EXPENSE' : null;

  if (hinted && signed && hinted !== signed) return null;
  return hinted ?? signed;
}

function parseNumeric(value: string, separator: CaptureDecimalSeparator): number | null {
  let text = value.trim();
  if (!text) return null;

  const negative = text.startsWith('-') || text.endsWith('-') || /^\(.*\)$/.test(text);
  text = text.replace(/[()+\-\s\u00a0]/g, '');
  if (!text || !/^[0-9.,]+$/.test(text)) return null;

  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  let decimal = separator;

  if (decimal === 'auto') {
    if (lastComma >= 0 && lastDot >= 0) {
      decimal = lastComma > lastDot ? ',' : '.';
    } else if (lastComma >= 0) {
      decimal = text.length - lastComma - 1 === 2 ? ',' : '.';
    } else if (lastDot >= 0) {
      decimal = text.length - lastDot - 1 === 2 ? '.' : ',';
    }
  }

  const normalized =
    decimal === ','
      ? text.replace(/\./g, '').replace(',', '.')
      : text.replace(/,/g, '');

  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return negative ? -amount : amount;
}

export function parseMovementAmount(
  value: unknown,
  separator: CaptureDecimalSeparator,
  typeHint?: unknown
): MovementAmountParse {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value === 0) return { amount: null, type: null };
    return {
      amount: Math.abs(value),
      type: resolveType(typeHint, value < 0 ? false : null),
    };
  }

  if (value instanceof Date) return { amount: null, type: null };

  const text = String(value ?? '').trim();
  if (!text) return { amount: null, type: null };

  const parsed = parseNumeric(text, separator);
  if (parsed == null) return { amount: null, type: null };

  const explicitPositive = text.startsWith('+');
  const explicitNegative =
    text.startsWith('-') || text.endsWith('-') || /^\(.*\)$/.test(text);
  const explicitSign = explicitPositive ? true : explicitNegative ? false : null;

  return {
    amount: Math.abs(parsed),
    type: resolveType(typeHint, explicitSign),
  };
}
