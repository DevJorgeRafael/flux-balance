import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canConfirmPending,
  createPendingFormValues,
  createReviewedState,
  resolvePendingCategoryId,
} from './pending-form.ts';

const reviewed = { amount: true, type: true, date: true };
const TIMESTAMP = '2026-12-07T00:00:00.000Z';

const ambiguous = {
  id: 'cap_1',
  status: 'PENDING',
  source: 'CSV',
  amount: 12.5,
  type: 'EXPENSE',
  description: 'Comercio',
  date: '2026-12-07',
  dedupeKey: 'key',
  needsReview: true,
  possibleDuplicate: false,
  accountId: null,
  bankReference: null,
  destinationAccountId: null,
  transferRole: null,
  eventKey: null,
  confirmedTransactionId: null,
  createdAt: '2026-12-07T00:00:00.000Z',
};

const parsed = {
  id: 'cap_2',
  ...ambiguous,
  needsReview: false,
};

const format = (amount) => amount.toFixed(2);

test('una fila ambigua muestra el tipo y monto interpretados y exige revisar la fecha', () => {
  const values = createPendingFormValues(ambiguous, format);
  assert.equal(values.amount, '12.50');
  assert.equal(values.type, 'EXPENSE');
  assert.equal(values.date, '2026-12-07');
  assert.equal(values.description, 'Comercio');

  const initialReview = createReviewedState(values, true);
  assert.deepEqual(initialReview, { amount: true, type: true, date: false });
  assert.equal(canConfirmPending(values, true, initialReview), false);
  assert.equal(canConfirmPending(values, true, reviewed), true);
});

test('la confirmación se habilita solo tras revisar monto, tipo y fecha', () => {
  const filled = { amount: '12.50', type: 'EXPENSE', date: '2026-12-07', description: 'Comercio' };
  assert.equal(canConfirmPending(filled, true, { amount: false, type: true, date: true }), false);
  assert.equal(canConfirmPending(filled, true, { amount: true, type: true, date: false }), false);
  assert.equal(canConfirmPending(filled, true, reviewed), true);
  assert.equal(canConfirmPending({ ...filled, amount: '' }, true, reviewed), false);
  assert.equal(
    canConfirmPending({ ...filled, type: 'TRANSFER' }, false, reviewed),
    true
  );
});

test('la categoría sugerida se usa antes que la primera del tipo', () => {
  const rules = [
    {
      id: 'rule-1',
      keyword: 'mercado',
      categoryId: 'cat_exp_food',
      type: 'EXPENSE',
      hits: 1,
      createdAt: TIMESTAMP,
      updatedAt: TIMESTAMP,
    },
  ];

  assert.equal(
    resolvePendingCategoryId('', 'Mercado Central', 'EXPENSE', rules),
    'cat_exp_food'
  );
  assert.equal(
    resolvePendingCategoryId('cat_custom', 'Mercado Central', 'EXPENSE', rules),
    'cat_custom'
  );
  assert.equal(resolvePendingCategoryId('', 'Mercado Central', 'INCOME', rules), '');
});

test('una fila sin ambigüedad usa los datos parseados y no requiere revisión', () => {
  const values = createPendingFormValues(parsed, format);
  assert.equal(values.amount, '12.50');
  assert.equal(values.type, 'EXPENSE');
  assert.equal(values.date, '2026-12-07');
  assert.equal(canConfirmPending(values, false, { amount: false, type: false, date: false }), true);
});
