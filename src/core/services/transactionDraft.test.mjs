import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseTransactionDraft,
  serializeTransactionDraft,
} from './transactionDraft.ts';

function draft() {
  return {
    type: 'EXPENSE',
    date: '2026-11-30',
    amount: '12,50',
    description: 'Café',
    accountId: 'acc_1',
    destinationAccountId: 'acc_2',
    categoryId: 'cat_exp_food',
  };
}

test('parseTransactionDraft reconstruye un borrador válido', () => {
  assert.deepEqual(parseTransactionDraft(serializeTransactionDraft(draft())), draft());
});

test('parseTransactionDraft acepta borradores sin fecha y usa hoy', () => {
  const { date, ...legacy } = draft();
  const parsed = parseTransactionDraft(JSON.stringify(legacy));
  const today = new Date();
  const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(parsed?.date, expected);
});

test('parseTransactionDraft rechaza datos ausentes o corruptos', () => {
  assert.equal(parseTransactionDraft(null), null);
  assert.equal(parseTransactionDraft(''), null);
  assert.equal(parseTransactionDraft('{no-es-json'), null);
  assert.equal(parseTransactionDraft(JSON.stringify({ type: 'OTRO' })), null);
  assert.equal(
    parseTransactionDraft(JSON.stringify({ ...draft(), description: 42 })),
    null
  );
});
