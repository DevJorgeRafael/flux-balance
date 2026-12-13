import type { WorkBook } from 'xlsx';
import * as XLSXNamespace from 'xlsx/dist/xlsx.mini.min.js';

import type { CapturedMovementDraft } from '../models/capturedMovement';
import { buildDedupeKey, normalizeDedupeValue } from './dedupe';
import {
  DEFAULT_CSV_PROFILE,
  ImportMovementsError,
  type CsvColumnProfile,
} from './csv-profile';
import { parseMovementAmount } from './parse-amount';
import { parseMovementDate } from './parse-date';

type XlsxModule = typeof import('xlsx');

const XLSX = ((XLSXNamespace as unknown as { default?: XlsxModule }).default ??
  XLSXNamespace) as XlsxModule;

export interface ImportMovementsResult {
  drafts: CapturedMovementDraft[];
  totalRows: number;
  needsReviewCount: number;
}

type Cell = unknown;
type Row = Cell[];

const HEADER_SCAN_LIMIT = 10;

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();
}

function columnIndexes(row: Row, profile: CsvColumnProfile) {
  const headers = row.map(normalizeHeader);
  const find = (name: string | undefined) =>
    name ? headers.indexOf(normalizeHeader(name)) : -1;

  return {
    date: find(profile.dateColumn),
    description: find(profile.descriptionColumn),
    amount: find(profile.amountColumn),
    type: find(profile.typeColumn),
    reference: find(profile.referenceColumn),
  };
}

function findHeader(rows: readonly Row[], profile: CsvColumnProfile) {
  for (let index = 0; index < Math.min(rows.length, HEADER_SCAN_LIMIT); index += 1) {
    const indexes = columnIndexes(rows[index], profile);
    if (indexes.date >= 0 && indexes.description >= 0 && indexes.amount >= 0) {
      return { index, indexes };
    }
  }
  return null;
}

function isEmptyRow(row: Row): boolean {
  return row.every((cell) => cell == null || String(cell).trim() === '');
}

function createId(index: number): string {
  return `cap_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 7)}`;
}

export function importMovements(
  bytes: Uint8Array,
  profile: CsvColumnProfile = DEFAULT_CSV_PROFILE
): ImportMovementsResult {
  let workbook: WorkBook;
  try {
    workbook = XLSX.read(bytes, {
      type: 'array',
      cellDates: true,
      FS: profile.delimiter,
    });
  } catch {
    throw new ImportMovementsError('emptyFile');
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new ImportMovementsError('emptyFile');

  const rows = XLSX.utils.sheet_to_json<Row>(workbook.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: null,
  });
  const header = findHeader(rows, profile);
  if (!header) throw new ImportMovementsError('missingColumns');

  const drafts: CapturedMovementDraft[] = [];
  const occurrences = new Map<string, number>();
  let needsReviewCount = 0;

  for (let index = header.index + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row || isEmptyRow(row)) continue;

    const rawDate = row[header.indexes.date];
    const rawAmount = row[header.indexes.amount];
    const rawDescription = row[header.indexes.description];
    const rawType = header.indexes.type >= 0 ? row[header.indexes.type] : undefined;
    const rawReference =
      header.indexes.reference >= 0 ? row[header.indexes.reference] : undefined;

    const date = parseMovementDate(rawDate, profile.dateFormat);
    const parsedAmount = parseMovementAmount(rawAmount, profile.decimalSeparator, rawType);
    const description = String(rawDescription ?? '').trim() || null;
    const needsReview =
      date === null || parsedAmount.amount === null || parsedAmount.type === null;
    if (needsReview) needsReviewCount += 1;

    const dedupeDate = date ?? rawDate;
    const dedupeAmount = parsedAmount.amount ?? rawAmount;
    const occurrenceKey = [
      normalizeDedupeValue(dedupeDate),
      normalizeDedupeValue(dedupeAmount),
      normalizeDedupeValue(description),
    ].join('\u001f');
    const occurrence = (occurrences.get(occurrenceKey) ?? 0) + 1;
    occurrences.set(occurrenceKey, occurrence);

    drafts.push({
      id: createId(index),
      source: 'CSV',
      amount: parsedAmount.amount,
      type: parsedAmount.type,
      description,
      date,
      dedupeKey: buildDedupeKey({
        source: 'CSV',
        occurrence,
        reference: rawReference,
        date: dedupeDate,
        amount: dedupeAmount,
        description,
      }),
      needsReview,
      possibleDuplicate: false,
      accountId: null,
      destinationAccountId: null,
      transferRole: null,
      bankReference: null,
      eventKey: null,
    });
  }

  return { drafts, totalRows: drafts.length, needsReviewCount };
}
