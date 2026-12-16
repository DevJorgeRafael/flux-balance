import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_CSV_PROFILE,
  ImportMovementsError,
} from './csv-profile.ts';
import { importMovements } from './import-movements.ts';

function fixture(name) {
  const path = fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
  return new Uint8Array(readFileSync(path));
}

test('mapea columnas, montos y fechas del perfil por defecto', () => {
  const result = importMovements(fixture('movimientos-basicos.csv'));

  assert.equal(DEFAULT_CSV_PROFILE.dateFormat, 'DD/MM/YYYY');
  assert.equal(result.totalRows, 6);
  assert.equal(result.needsReviewCount, 1);
  assert.equal(
    result.drafts.find((draft) => draft.description === 'Supermercado').date,
    '2026-12-07'
  );
  assert.deepEqual(
    {
      amount: result.drafts[0].amount,
      type: result.drafts[0].type,
      date: result.drafts[0].date,
      description: result.drafts[0].description,
      needsReview: result.drafts[0].needsReview,
    },
    {
      amount: 12.5,
      type: 'EXPENSE',
      date: '2026-12-07',
      description: 'Ton Grande',
      needsReview: false,
    }
  );

  const ambiguous = result.drafts.find((draft) => draft.description === 'Comercio ambiguo');
  assert.ok(ambiguous);
  assert.equal(ambiguous.needsReview, true);
  assert.equal(ambiguous.amount, null);
  assert.equal(ambiguous.date, null);
  assert.equal(ambiguous.type, null);
});

test('reimportar el mismo archivo produce las mismas llaves de dedupe', () => {
  const first = importMovements(fixture('movimientos-basicos.csv'));
  const second = importMovements(fixture('movimientos-basicos.csv'));

  assert.deepEqual(
    first.drafts.map((draft) => draft.dedupeKey),
    second.drafts.map((draft) => draft.dedupeKey)
  );
});

test('dos compras idénticas legítimas generan dos pendientes', () => {
  const result = importMovements(fixture('movimientos-basicos.csv'));
  const identical = result.drafts.filter(
    (draft) => draft.description === 'Cafeteria'
  );

  assert.equal(identical.length, 2);
  assert.notEqual(identical[0].dedupeKey, identical[1].dedupeKey);
});

test('fixture anonimizada con ; y decimal coma usa el perfil configurado', () => {
  const profile = { ...DEFAULT_CSV_PROFILE, delimiter: ';', decimalSeparator: ',', dateFormat: 'DD/MM/YYYY' };
  const result = importMovements(fixture('movimientos-banco-anonimo.csv'), profile);

  assert.equal(result.totalRows, 2);
  assert.equal(result.needsReviewCount, 0);
  assert.deepEqual(
    {
      date: result.drafts[0].date,
      amount: result.drafts[0].amount,
      type: result.drafts[0].type,
    },
    { date: '2026-12-07', amount: 12.5, type: 'EXPENSE' }
  );
  assert.equal(result.drafts[1].amount, 450);
  assert.equal(result.drafts[1].type, 'INCOME');
});

test('archivos que se solapan en febrero no duplican las filas de febrero', () => {
  const januaryFebruary = importMovements(fixture('movimientos-ene-feb.csv'));
  const februaryMarch = importMovements(fixture('movimientos-feb-mar.csv'));

  const febrero = (drafts) =>
    drafts.filter((draft) => draft.date === '2026-02-05').map((draft) => draft.dedupeKey);

  assert.deepEqual(febrero(januaryFebruary.drafts), febrero(februaryMarch.drafts));
  assert.equal(febrero(januaryFebruary.drafts).length, 2);
  assert.notEqual(febrero(januaryFebruary.drafts)[0], febrero(januaryFebruary.drafts)[1]);

  const allKeys = new Set([
    ...januaryFebruary.drafts.map((draft) => draft.dedupeKey),
    ...februaryMarch.drafts.map((draft) => draft.dedupeKey),
  ]);
  assert.equal(allKeys.size, 4);
});

test('un perfil personalizado mapea otras cabeceras y signos', () => {
  const profile = {
    ...DEFAULT_CSV_PROFILE,
    delimiter: ',',
    dateColumn: 'Date',
    descriptionColumn: 'Merchant',
    amountColumn: 'Value',
    typeColumn: 'Direction',
    referenceColumn: 'Ref',
    decimalSeparator: '.',
  };
  const result = importMovements(fixture('movimientos-personalizados.csv'), profile);

  assert.equal(result.totalRows, 2);
  assert.equal(result.needsReviewCount, 0);
  assert.equal(result.drafts[0].type, 'INCOME');
  assert.equal(result.drafts[0].amount, 15.25);
  assert.equal(result.drafts[1].type, 'EXPENSE');
});

test('un archivo sin las columnas requeridas falla con código', () => {
  assert.throws(
    () => importMovements(fixture('movimientos-basicos.csv'), { ...DEFAULT_CSV_PROFILE, dateColumn: 'nope' }),
    (error) => error instanceof ImportMovementsError && error.code === 'missingColumns'
  );
});
