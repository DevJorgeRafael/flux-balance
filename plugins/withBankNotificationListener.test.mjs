import test from 'node:test';
import assert from 'node:assert/strict';

import plugin from './withBankNotificationListener.js';

const { SERVICE_NAME, GRADLE_PROPERTY } = plugin;

function minimalManifest(services) {
  return {
    manifest: {
      application: [
        {
          $: { 'android:name': 'com.devjorgerafael.flux_balance.MainApplication' },
          service: services,
        },
      ],
    },
  };
}

async function runMods({ services = [], gradleProperties = [] } = {}) {
  const config = plugin.withBankNotificationListener({
    name: 'flux-balance',
    mods: {},
  });
  const manifestConfig = await config.mods.android.manifest({
    name: 'flux-balance',
    modResults: minimalManifest(services),
    modRequest: { projectRoot: '.', platformProjectRoot: '.', modName: 'manifest' },
  });
  const gradleConfig = await config.mods.android.gradleProperties({
    name: 'flux-balance',
    modResults: gradleProperties,
    modRequest: {
      projectRoot: '.',
      platformProjectRoot: '.',
      modName: 'gradleProperties',
    },
  });
  return {
    services: manifestConfig.modResults.manifest.application[0].service || [],
    gradleProperties: gradleConfig.modResults,
  };
}

function gradleValue(gradleProperties) {
  return gradleProperties.find(
    (item) => item.type === 'property' && item.key === GRADLE_PROPERTY
  )?.value;
}

test('el plugin declara el servicio con BIND_NOTIFICATION_LISTENER_SERVICE', async () => {
  const result = await runMods();
  const service = result.services.find(
    (item) => item.$?.['android:name'] === SERVICE_NAME
  );

  assert.equal(result.services.length, 1);
  assert.equal(
    service?.$?.['android:permission'],
    'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE'
  );
  assert.equal(gradleValue(result.gradleProperties), 'true');
});

test('el plugin conserva el servicio si ya estaba declarado', async () => {
  const first = await runMods();
  const second = await runMods({
    services: first.services,
    gradleProperties: first.gradleProperties,
  });

  assert.equal(second.services.length, 1);
  assert.equal(
    second.gradleProperties.filter(
      (item) => item.type === 'property' && item.key === GRADLE_PROPERTY
    ).length,
    1
  );
  assert.equal(gradleValue(second.gradleProperties), 'true');
});

test('el permiso del usuario decide si el listener se enlaza', async () => {
  const result = await runMods();
  assert.equal(result.services.length, 1);
  assert.equal(gradleValue(result.gradleProperties), 'true');
  assert.equal(
    result.services.some(
      (service) => service.$?.['android:name'] === SERVICE_NAME
    ),
    true
  );
});
