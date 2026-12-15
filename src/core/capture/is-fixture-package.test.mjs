import test from 'node:test';
import assert from 'node:assert/strict';

import { isFixturePackage } from './is-fixture-package.ts';

test('el paquete fixture se acepta siempre, pero solo responde al permiso del usuario', () => {
  assert.equal(isFixturePackage('com.android.shell'), true);
  assert.equal(isFixturePackage('com.banco.pichincha'), false);
});
