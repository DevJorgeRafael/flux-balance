import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  isPackageAllowed,
  isRuleAvailableInBuild,
  matchRule,
  normalizeText,
  validateRulePattern,
} from './notification-rules.ts';

const presets = JSON.parse(
  readFileSync(fileURLToPath(new URL('./presets/ec.json', import.meta.url)), 'utf8')
);

function pichinchaRules() {
  const bank = presets.banks.find((item) => item.bankId === 'pichincha');
  return bank.rules.map((rule) => ({
    ...rule,
    source: 'NOTIFICATION',
    bankId: bank.bankId,
    packagePattern: bank.packagePattern,
    titlePattern: rule.titlePattern,
    expectedType: rule.expectedType,
    kind: rule.kind,
    currencyHint: rule.currencyHint,
    enabled: true,
    synthetic: bank.synthetic,
  }));
}

test('normalizeText limita longitud, quita acentos y colapsa espacios', () => {
  const value = '  Compra   en  La  Tóndi  '.repeat(200);
  const normalized = normalizeText(value);
  assert.ok(normalized.length <= 2000);
  assert.equal(normalized.includes('Tóndi'), false);
  assert.equal(normalized.includes('  '), false);
});

test('valida patrones y rechaza patrones con riesgo de ReDoS', () => {
  const rules = pichinchaRules();
  assert.equal(rules.every(validateRulePattern), true);
  assert.equal(
    validateRulePattern({ ...rules[0], pattern: '(a+)+$', flags: '' }),
    false
  );
  assert.equal(validateRulePattern({ ...rules[0], flags: 'gi' }), false);
  assert.equal(validateRulePattern({ ...rules[0], pattern: '\\1' }), false);
});

test('una regla sintética solo se carga en debug', () => {
  const synthetic = pichinchaRules()[0];
  assert.equal(isRuleAvailableInBuild(synthetic, true), true);
  assert.equal(isRuleAvailableInBuild(synthetic, false), false);
  assert.equal(
    isRuleAvailableInBuild({ ...synthetic, synthetic: false }, false),
    true
  );
});

test('la lista blanca solo acepta paquetes configurados y el fixture en debug', () => {
  const rules = pichinchaRules();
  assert.equal(isPackageAllowed('com.android.shell', rules, false), false);
  assert.equal(isPackageAllowed('com.android.shell', rules, true), true);
  assert.equal(isPackageAllowed('com.banco.otro', rules, true), false);

  const configured = rules.map((rule) => ({
    ...rule,
    packagePattern: 'com\\.banco\\.pichincha',
  }));
  assert.equal(isPackageAllowed('com.banco.pichincha', configured, false), true);
});

test('matchRule selecciona la regla de compra y descarta un aviso', () => {
  const rules = pichinchaRules();
  const match = matchRule(
    {
      packageName: 'com.android.shell',
      title: 'Banco Pichincha',
      text: 'Compra por USD 12,50 en LA TONDI el 07/12 ref REF-001',
    },
    rules,
    true
  );
  assert.equal(match?.rule.id, 'pichincha_compra_sintetica');
  assert.equal(match?.groups.amount, '12,50');

  const discarded = matchRule(
    {
      packageName: 'com.android.shell',
      title: 'Banco Pichincha',
      text: 'Su estado de cuenta está disponible en la app.',
    },
    rules,
    true
  );
  assert.equal(discarded, null);
});
