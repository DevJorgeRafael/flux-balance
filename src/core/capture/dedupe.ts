import type { CapturedMovementSource } from '../models/capturedMovement';

function fnv32(value: string, seed: number, prime: number): number {
  let hash = seed >>> 0;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, prime) >>> 0;
  }
  return hash >>> 0;
}

function hash(parts: readonly string[]): string {
  const text = parts.join('\u001f');
  const left = fnv32(text, 0x811c9dc5, 0x01000193);
  const right = fnv32(text, 0x9e3779b9, 0x85ebca6b);
  return `${left.toString(16).padStart(8, '0')}${right.toString(16).padStart(8, '0')}`;
}

export function normalizeDedupeValue(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export interface DedupeInput {
  source: CapturedMovementSource;
  occurrence: number;
  reference?: unknown;
  date?: unknown;
  amount?: unknown;
  description?: unknown;
}

export function buildDedupeKey(input: DedupeInput): string {
  const reference = normalizeDedupeValue(input.reference);
  if (reference) {
    return `${input.source}:ref:${hash([input.source, reference])}`;
  }

  return `${input.source}:day:${hash([
    input.source,
    normalizeDedupeValue(input.date),
    normalizeDedupeValue(input.amount),
    normalizeDedupeValue(input.description),
    String(input.occurrence),
  ])}`;
}
