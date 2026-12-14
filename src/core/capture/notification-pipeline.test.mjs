import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  createEventKey,
  runNotificationPipeline,
} from './notification-pipeline.ts';
import {
  isDateNearEvent,
  parseNotificationAmount,
  parseNotificationDate,
  parseNotificationDirection,
} from './parse-notification.ts';

function fixture(name) {
  const path = fileURLToPath(
    new URL(`./fixtures/notifications/pichincha-sintetico/${name}.json`, import.meta.url)
  );
  return JSON.parse(readFileSync(path, 'utf8'));
}

function baseRule(overrides = {}) {
  return {
    id: 'rule',
    source: 'NOTIFICATION',
    bankId: 'banco',
    packagePattern: '',
    titlePattern: null,
    pattern: 'compra por USD\\s+(?<amount>[\\d.,]+) en (?<merchant>.+) el (?<date>\\d{2}/\\d{2})',
    flags: 'i',
    expectedType: 'EXPENSE',
    kind: 'compra',
    amountFormat: 'comma_decimal',
    dateFormat: 'DD/MM',
    currencyHint: 'USD',
    priority: 1,
    enabled: true,
    synthetic: false,
    version: 1,
    ...overrides,
  };
}

test('parsea montos con moneda y separadores configurables', () => {
  assert.equal(parseNotificationAmount('USD 12,50', 'comma_decimal'), 12.5);
  assert.equal(parseNotificationAmount('USD 1.234,56', 'comma_decimal'), 1234.56);
  assert.equal(parseNotificationAmount('12.50', 'dot_decimal'), 12.5);
  assert.equal(parseNotificationAmount('abc', 'auto'), null);
});

test('parsea fechas dd/mm con el año del evento', () => {
  const postedAt = Date.UTC(2026, 11, 7);
  assert.equal(parseNotificationDate('07/12', 'DD/MM', postedAt), '2026-12-07');
  assert.equal(parseNotificationDate('31/02', 'DD/MM', postedAt), null);
});

test('una fecha a más de tres días del evento obliga a revisión', () => {
  const postTime = Date.UTC(2027, 0, 1);
  assert.equal(isDateNearEvent('2027-12-31', postTime), false);
  assert.equal(isDateNearEvent('2027-01-01', postTime), true);

  const rule = baseRule({
    bankId: 'ficticio',
    packagePattern: 'com\\.banco\\.ficticio',
  });
  const result = runNotificationPipeline({
    event: {
      packageName: 'com.banco.ficticio',
      title: 'Banco Ficticio',
      text: 'Compra por USD 5,00 en TIENDA el 31/12',
      postedAt: postTime,
      key: 'evt-cruce-anio',
    },
    rules: [rule],
    isFixture: false,
    occurrenceCount: 0,
    transactions: [],
  });
  assert.equal(result.draft?.date, '2027-12-31');
  assert.equal(result.draft?.needsReview, true);
});

test('una dirección contradictoria queda ambigua', () => {
  const rule = baseRule();
  assert.equal(parseNotificationDirection(rule, {}), 'EXPENSE');
  assert.equal(parseNotificationDirection(rule, { direction: 'abono' }), null);
});

test('el pipeline procesa las fixtures anonimizadas de Pichincha sintético', () => {
  const names = [
    'compra',
    'transferencia-recibida',
    'transferencia-enviada',
    'aviso-no-movimiento',
  ];
  for (const name of names) {
    const data = fixture(name);
    const rules = [baseRule({
      id: data.expected.ruleId ?? 'rule',
      pattern: data.expected.discarded
        ? 'movimiento'
        : data.expected.type === 'INCOME'
          ? 'abono recibido por USD (?<amount>[\\d.,]+) de (?<merchant>.+) el (?<date>\\d{2}/\\d{2})(?: ref (?<reference>[A-Z0-9-]+))?'
          : data.expected.description === 'juan perez'
            ? 'transferencia enviada por USD (?<amount>[\\d.,]+) a (?<merchant>.+) el (?<date>\\d{2}/\\d{2})(?: ref (?<reference>[A-Z0-9-]+))?'
            : 'compra por USD (?<amount>[\\d.,]+) en (?<merchant>.+) el (?<date>\\d{2}/\\d{2})(?: ref (?<reference>[A-Z0-9-]+))?',
      expectedType: data.expected.type ?? null,
      kind: data.expected.type === 'INCOME' ? 'abono recibido' : 'compra',
    })];

    const result = runNotificationPipeline({
      event: { ...data.event, title: 'Banco Pichincha' },
      rules,
      isFixture: true,
      occurrenceCount: 0,
      transactions: [],
    });

    if (data.expected.discarded) {
      assert.equal(result.discarded, true);
      assert.equal(result.draft, null);
      continue;
    }
    assert.equal(result.discarded, false);
    assert.equal(result.draft.amount, data.expected.amount);
    assert.equal(result.draft.type, data.expected.type);
    assert.equal(result.draft.description, data.expected.description);
    assert.equal(result.draft.date, data.expected.date);
    assert.equal(result.draft.bankReference, data.expected.bankReference);
    assert.equal(result.draft.needsReview, false);
    assert.equal(result.draft.source, 'NOTIFICATION');
  }
});

test('agregar un banco al preset no requiere cambios en el pipeline', () => {
  const rule = baseRule({
    id: 'ficticio_compra',
    bankId: 'ficticio',
    packagePattern: 'com\\.banco\\.ficticio',
    pattern: 'pago de USD (?<amount>[\\d.,]+) en (?<merchant>.+) el (?<date>\\d{2}/\\d{2})',
  });
  const result = runNotificationPipeline({
    event: {
      packageName: 'com.banco.ficticio',
      title: 'Banco Ficticio',
      text: 'Pago de USD 9,99 en TIENDA el 07/12',
      postedAt: Date.UTC(2026, 11, 7),
      key: 'evt-ficticio',
    },
    rules: [rule],
    isFixture: false,
    occurrenceCount: 0,
    transactions: [],
  });

  assert.equal(result.draft?.amount, 9.99);
  assert.equal(result.draft?.type, 'EXPENSE');
});

test('dedupe usa referencia o contador de ocurrencias', () => {
  const rule = baseRule({
    bankId: 'ficticio',
    packagePattern: 'com\\.banco\\.ficticio',
  });
  const event = {
    packageName: 'com.banco.ficticio',
    title: 'Banco Ficticio',
    text: 'Compra por USD 5,00 en CAFETERIA el 07/12',
    postedAt: Date.UTC(2026, 11, 7),
    key: 'evt-1',
  };
  const args = { event, rules: [rule], isFixture: false, transactions: [] };

  const first = runNotificationPipeline({ ...args, occurrenceCount: 0 }).draft;
  const second = runNotificationPipeline({
    ...args,
    event: { ...event, key: 'evt-2' },
    occurrenceCount: 1,
  }).draft;
  assert.notEqual(first.dedupeKey, second.dedupeKey);
  assert.equal(createEventKey(event), createEventKey(event));

  const withRef = runNotificationPipeline({
    ...args,
    event: { ...event, text: `${event.text} ref REF-9` },
    rules: [baseRule({
      bankId: 'ficticio',
      packagePattern: 'com\\.banco\\.ficticio',
      pattern: 'compra por USD (?<amount>[\\d.,]+) en (?<merchant>.+) el (?<date>\\d{2}/\\d{2})(?: ref (?<reference>[A-Z0-9-]+))?',
    })],
    occurrenceCount: 9,
  }).draft;
  assert.equal(withRef.bankReference, 'ref-9');
});
