import test from 'node:test';
import assert from 'node:assert/strict';

import { shouldRefreshPending } from './pending-refresh.ts';

test('el cambio de revisión fuerza el refresco de bandeja y contadores', () => {
  assert.equal(shouldRefreshPending(0, 0), false);
  assert.equal(shouldRefreshPending(0, 1), true);
  assert.equal(shouldRefreshPending(5, 6), true);
});
