import test from 'node:test';
import assert from 'node:assert/strict';

import { buildDedupeKey } from './dedupe.ts';
import { parseMovementAmount } from './parse-amount.ts';
import { parseMovementDate } from './parse-date.ts';

test('parsea montos con separadores decimales y signos explícitos', () => {
  assert.deepEqual(parseMovementAmount('12,50', 'auto', 'gasto'), {
    amount: 12.5,
    type: 'EXPENSE',
  });
  assert.deepEqual(parseMovementAmount('1.234,56', 'auto', 'gasto'), {
    amount: 1234.56,
    type: 'EXPENSE',
  });
  assert.deepEqual(parseMovementAmount('1,234.56', 'auto', 'ingreso'), {
    amount: 1234.56,
    type: 'INCOME',
  });
  assert.deepEqual(parseMovementAmount('-12,50', 'auto'), {
    amount: 12.5,
    type: 'EXPENSE',
  });
  assert.deepEqual(parseMovementAmount('+12,50', 'auto'), {
    amount: 12.5,
    type: 'INCOME',
  });
  assert.deepEqual(parseMovementAmount(-7.5, 'auto', undefined), {
    amount: 7.5,
    type: 'EXPENSE',
  });
  assert.deepEqual(parseMovementAmount('no-numero', 'auto', 'gasto'), {
    amount: null,
    type: null,
  });
});

test('un tipo contradictorio con el signo queda ambiguo', () => {
  assert.equal(parseMovementAmount('-5,00', 'auto', 'ingreso').type, null);
  assert.equal(parseMovementAmount('5,00', 'auto', undefined).type, null);
});

test('parsea fechas ISO y según el formato configurado', () => {
  assert.equal(parseMovementDate('2026-12-07', 'auto'), '2026-12-07');
  assert.equal(parseMovementDate(new Date('2026-12-07T12:00:00Z'), 'auto'), '2026-12-07');
  assert.equal(parseMovementDate('07/12/2026', 'auto'), null);
  assert.equal(parseMovementDate('31/12/2026', 'auto'), '2026-12-31');
  assert.equal(parseMovementDate('07/12/2026', 'DD/MM/YYYY'), '2026-12-07');
  assert.equal(parseMovementDate('12/07/2026', 'MM/DD/YYYY'), '2026-12-07');
  assert.equal(parseMovementDate('2026-02-30', 'auto'), null);
});

test('la deduplicación usa referencia o combinación diaria con contador', () => {
  const base = {
    source: 'CSV',
    occurrence: 1,
    date: '2026-12-07',
    amount: 12.5,
    description: 'Comercio',
  };

  assert.equal(
    buildDedupeKey({ ...base, reference: 'REF-1' }),
    buildDedupeKey({ ...base, occurrence: 9, reference: 'REF-1' })
  );
  assert.notEqual(
    buildDedupeKey(base),
    buildDedupeKey({ ...base, occurrence: 2 })
  );
  assert.notEqual(
    buildDedupeKey(base),
    buildDedupeKey({ ...base, date: '2026-12-08' })
  );
  assert.equal(buildDedupeKey(base), buildDedupeKey({ ...base }));
});
