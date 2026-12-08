import type { CaptureDateFormat } from './csv-profile';

function toIsoDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseParts(text: string, format: CaptureDateFormat): string | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) {
    return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const parts = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.exec(text);
  if (!parts) return null;

  const first = Number(parts[1]);
  const second = Number(parts[2]);
  const year = Number(parts[3]);

  if (format === 'YYYY-MM-DD') return null;
  if (format === 'DD/MM/YYYY' || format === 'DD-MM-YYYY') {
    return toIsoDate(year, second, first);
  }
  if (format === 'MM/DD/YYYY') {
    return toIsoDate(year, first, second);
  }

  if (first <= 12 && second <= 12) return null;
  if (first > 12) return toIsoDate(year, second, first);
  return toIsoDate(year, first, second);
}

export function parseMovementDate(
  value: unknown,
  format: CaptureDateFormat = 'auto'
): string | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return toIsoDate(
      value.getUTCFullYear(),
      value.getUTCMonth() + 1,
      value.getUTCDate()
    );
  }

  if (typeof value === 'number') return null;

  const text = String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .trim();
  if (!text) return null;

  const normalized = text.replace(/\s+/g, '');
  return parseParts(normalized, format);
}
