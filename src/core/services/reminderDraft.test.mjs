import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseReminderDraft,
  serializeReminderDraft,
} from './reminderDraft.ts';

function draft() {
  return {
    title: 'Renta',
    type: 'EXPENSE',
    description: 'Pago mensual',
    amount: '1200',
    accountId: 'acc-1',
    categoryId: 'cat-1',
    recurrence: 'MONTHLY',
    startDate: '2020-01-01',
    time: '09:00',
  };
}

test('parseReminderDraft reconstruye un borrador válido y conserva fechas vencidas', () => {
  assert.deepEqual(parseReminderDraft(serializeReminderDraft(draft())), draft());
});

test('parseReminderDraft rechaza datos ausentes o corruptos', () => {
  assert.equal(parseReminderDraft(null), null);
  assert.equal(parseReminderDraft(''), null);
  assert.equal(parseReminderDraft('{no-es-json'), null);
  assert.equal(parseReminderDraft(JSON.stringify({ ...draft(), type: 'TRANSFER' })), null);
  assert.equal(
    parseReminderDraft(JSON.stringify({ ...draft(), recurrence: 'YEARLY' })),
    null
  );
  assert.equal(parseReminderDraft(JSON.stringify({ ...draft(), title: 42 })), null);
});
