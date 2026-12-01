import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isoFromLocalDateKey,
  isTodayLocalDateKey,
  localDateKeyFromIso,
} from './transactionDate.ts';

test('localDateKeyFromIso convierte un ISO a fecha local', () => {
  const local = new Date(2026, 10, 30);
  assert.equal(localDateKeyFromIso(local.toISOString()), '2026-11-30');
});

test('localDateKeyFromIso usa hoy para fechas inválidas', () => {
  const today = new Date();
  const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(localDateKeyFromIso('no-es-fecha'), expected);
});

test('isoFromLocalDateKey conserva el día local', () => {
  const iso = isoFromLocalDateKey('2026-11-30');
  const local = new Date(iso);
  assert.equal(local.getFullYear(), 2026);
  assert.equal(local.getMonth(), 10);
  assert.equal(local.getDate(), 30);
});

test('isTodayLocalDateKey reconoce hoy', () => {
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(isTodayLocalDateKey(key), true);
  assert.equal(isTodayLocalDateKey('2020-01-01'), false);
});
