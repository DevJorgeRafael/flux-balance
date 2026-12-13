import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isPossibleDuplicateWithPending,
  markPossibleDuplicates,
} from './duplicate-detection.ts';

const transaction = {
  id: 'tx_1',
  type: 'EXPENSE',
  totalAmount: 30,
  description: 'Mercado Central',
  date: '2026-02-05T12:00:00.000Z',
  createdAt: '2026-02-05T12:00:00.000Z',
  splits: [],
};

function draft(overrides = {}) {
  return {
    id: 'cap_1',
    source: 'CSV',
    amount: 30,
    type: 'EXPENSE',
    description: 'Mercado Central',
    date: '2026-02-05',
    dedupeKey: 'key-1',
    needsReview: false,
    possibleDuplicate: false,
    accountId: null,
    bankReference: null,
    destinationAccountId: null,
    transferRole: null,
    eventKey: null,
    ...overrides,
  };
}

test('marca como posible duplicado un movimiento existente igual', () => {
  const [marked] = markPossibleDuplicates([draft()], [transaction]);
  assert.equal(marked.possibleDuplicate, true);
});

test('no marca duplicados por fecha, monto, descripción o tipo distinto', () => {
  const cases = [
    draft({ date: '2026-02-06' }),
    draft({ amount: 31 }),
    draft({ description: 'Otro comercio' }),
    draft({ type: 'INCOME' }),
  ];
  const marked = markPossibleDuplicates(cases, [transaction]);
  assert.deepEqual(marked.map((item) => item.possibleDuplicate), [false, false, false, false]);
});

test('un CSV y una notificación del mismo gasto quedan relacionados como duplicado', () => {
  const common = {
    amount: 30,
    type: 'EXPENSE',
    description: 'Mercado Central',
    date: '2026-02-05',
  };
  const csv = draft({ ...common, id: 'cap_csv', source: 'CSV', dedupeKey: 'csv' });
  const notification = draft({
    ...common,
    id: 'cap_notif',
    source: 'NOTIFICATION',
    dedupeKey: 'notif',
  });

  assert.equal(isPossibleDuplicateWithPending(csv, [notification]), true);
  assert.equal(isPossibleDuplicateWithPending(notification, [csv]), true);
});

test('una fila ambigua no se marca como duplicada', () => {
  const [marked] = markPossibleDuplicates(
    [draft({ amount: null, date: null, type: null, needsReview: true })],
    [transaction]
  );
  assert.equal(marked.possibleDuplicate, false);
});
