import test from 'node:test';
import assert from 'node:assert/strict';

import { shouldShowPendingHomeCard } from './pending-home-visibility.ts';

test('la tarjeta del Home aparece solo con pendientes y después de cargar', () => {
  assert.equal(shouldShowPendingHomeCard({ isEnabled: true, isLoading: true, count: 3 }), false);
  assert.equal(shouldShowPendingHomeCard({ isEnabled: true, isLoading: false, count: 0 }), false);
  assert.equal(shouldShowPendingHomeCard({ isEnabled: false, isLoading: false, count: 3 }), false);
  assert.equal(shouldShowPendingHomeCard({ isEnabled: true, isLoading: false, count: 1 }), true);
  assert.equal(shouldShowPendingHomeCard({ isEnabled: true, isLoading: false, count: 3 }), true);
  assert.equal(shouldShowPendingHomeCard({ isEnabled: true, isLoading: false, count: 12 }), true);
});
