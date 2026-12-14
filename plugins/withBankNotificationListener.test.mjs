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

async function runMods(props, { services = [], gradleProperties = [] } = {}) {
  const config = plugin.withBankNotificationListener(
    { name: 'flux-balance', mods: {} },
    props
  );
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

test('deshabilitado no inyecta el servicio y escribe la propiedad en false', async () => {
  const result = await runMods({ enabled: false });
  assert.equal(result.services.length, 0);
  assert.equal(gradleValue(result.gradleProperties), 'false');
});

test('deshabilitado elimina un servicio inyectado previamente', async () => {
  const result = await runMods(
    { enabled: false },
    { services: [plugin.createBankCaptureService()] }
  );
  assert.equal(result.services.length, 0);
  assert.equal(
    result.services.some((service) => service.$?.['android:name'] === SERVICE_NAME),
    false
  );
  assert.equal(gradleValue(result.gradleProperties), 'false');
});

test('habilitado inyecta el servicio con BIND_NOTIFICATION_LISTENER_SERVICE', async () => {
  const result = await runMods({ enabled: true });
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

test('los mods son idempotentes en ambos estados', async () => {
  const enabledOnce = await runMods({ enabled: true });
  const enabledTwice = await runMods(
    { enabled: true },
    {
      services: enabledOnce.services,
      gradleProperties: enabledOnce.gradleProperties,
    }
  );
  assert.equal(enabledTwice.services.length, 1);
  assert.equal(
    enabledTwice.gradleProperties.filter(
      (item) => item.type === 'property' && item.key === GRADLE_PROPERTY
    ).length,
    1
  );

  const disabledOnce = await runMods(
    { enabled: false },
    {
      services: enabledTwice.services,
      gradleProperties: enabledTwice.gradleProperties,
    }
  );
  const disabledTwice = await runMods(
    { enabled: false },
    {
      services: disabledOnce.services,
      gradleProperties: disabledOnce.gradleProperties,
    }
  );
  assert.equal(disabledTwice.services.length, 0);
  assert.equal(
    disabledTwice.gradleProperties.filter(
      (item) => item.type === 'property' && item.key === GRADLE_PROPERTY
    ).length,
    1
  );
  assert.equal(gradleValue(disabledTwice.gradleProperties), 'false');
});

test('la variable de entorno habilita la captura sin props', async () => {
  const previous = process.env.FLUX_BANK_CAPTURE_ENABLED;
  try {
    process.env.FLUX_BANK_CAPTURE_ENABLED = '1';
    const result = await runMods({ enabled: false });
    assert.equal(result.services.length, 1);
    assert.equal(gradleValue(result.gradleProperties), 'true');
  } finally {
    if (previous === undefined) {
      delete process.env.FLUX_BANK_CAPTURE_ENABLED;
    } else {
      process.env.FLUX_BANK_CAPTURE_ENABLED = previous;
    }
  }
});
