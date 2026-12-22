import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calendarDateKey,
  formatTransactionGroupTitle,
  getDayEndBalanceByDate,
  groupTransactionsByDate,
  transactionDateKey,
} from './transaction-groups.ts';

test('agrupa por día conservando el orden de llegada', () => {
  const groups = groupTransactionsByDate([
    { id: 'a', date: '2026-12-22' },
    { id: 'b', date: '2026-12-22T18:30:00' },
    { id: 'c', date: '2026-12-21' },
    { id: 'd', date: '2026-12-22' },
  ]);

  assert.deepEqual(
    groups.map((group) => [group.dateKey, group.transactions.map((tx) => tx.id)]),
    [
      ['2026-12-22', ['a', 'b', 'd']],
      ['2026-12-21', ['c']],
    ]
  );
});

test('el cierre del día es el residual del movimiento más reciente de la fecha', () => {
  const closings = getDayEndBalanceByDate([
    { date: '2026-12-22', balanceAfter: 1401.55 },
    { date: '2026-12-22', balanceAfter: 1491.55 },
    { date: '2026-12-21', balanceAfter: 1497.55 },
    { date: '2026-12-20' },
  ]);

  assert.equal(closings.get('2026-12-22'), 1401.55);
  assert.equal(closings.get('2026-12-21'), 1497.55);
  assert.equal(closings.has('2026-12-20'), false);
});

test('sin movimientos no hay grupos', () => {
  assert.deepEqual(groupTransactionsByDate([]), []);
});

function daysAgoKey(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return calendarDateKey(date);
}

const GROUP_LABELS = { today: 'Hoy', yesterday: 'Ayer' };

test('el título usa Hoy/Ayer, día de semana dentro de la semana y fecha numérica desde los siete días', () => {
  assert.equal(formatTransactionGroupTitle(daysAgoKey(0), 'es', GROUP_LABELS), 'Hoy');
  assert.equal(formatTransactionGroupTitle(daysAgoKey(1), 'es', GROUP_LABELS), 'Ayer');

  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const weekday = threeDaysAgo.toLocaleDateString('es', { weekday: 'long' });
  const expectedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  assert.equal(
    formatTransactionGroupTitle(daysAgoKey(3), 'es', GROUP_LABELS),
    expectedWeekday
  );

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const numeric = sevenDaysAgo.toLocaleDateString('es', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  assert.equal(formatTransactionGroupTitle(daysAgoKey(7), 'es', GROUP_LABELS), numeric);
  assert.match(numeric, /^\d{1,2}\/\d{1,2}\/\d{4}$/);
  assert.match(formatTransactionGroupTitle(daysAgoKey(30), 'es', GROUP_LABELS), /^\d{1,2}\/\d{1,2}\/\d{4}$/);
});

test('la clave de día usa la fecha calendario local y respalda con el prefijo', () => {
  assert.equal(transactionDateKey('2026-12-22'), '2026-12-22');
  assert.equal(transactionDateKey('2026-12-22T23:59:00'), '2026-12-22');
  assert.equal(transactionDateKey('no-es-fecha'), 'no-es-fech');
  assert.equal(calendarDateKey(new Date(2026, 11, 22)), '2026-12-22');
});
