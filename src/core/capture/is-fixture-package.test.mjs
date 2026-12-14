import test from 'node:test';
import assert from 'node:assert/strict';

import { isFixturePackage } from './is-fixture-package.ts';

test('el paquete fixture solo se acepta en debug', () => {
  assert.equal(isFixturePackage('com.android.shell', true), true);
  assert.equal(isFixturePackage('com.android.shell', false), false);
  assert.equal(isFixturePackage('com.banco.pichincha', true), false);
});
