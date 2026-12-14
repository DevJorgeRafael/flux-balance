const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidManifest,
  withGradleProperties,
} = require('expo/config-plugins');

const SERVICE_NAME = 'expo.modules.fluxbankcapture.BankNotificationListenerService';
const GRADLE_PROPERTY = 'fluxBankCaptureEnabled';

function resolveEnabled(props, env = process.env) {
  return props?.enabled === true || env?.FLUX_BANK_CAPTURE_ENABLED === '1';
}

function createBankCaptureService() {
  return {
    $: {
      'android:name': SERVICE_NAME,
      'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
      'android:exported': 'true',
      'android:label': '@string/app_name',
    },
    'intent-filter': [
      {
        action: [
          {
            $: {
              'android:name':
                'android.service.notification.NotificationListenerService',
            },
          },
        ],
      },
    ],
  };
}

function applyBankCaptureService(manifest, enabled) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const services = application.service || [];
  const present = services.some(
    (service) => service?.$?.['android:name'] === SERVICE_NAME
  );

  if (enabled) {
    if (!present) services.push(createBankCaptureService());
    application.service = services;
  } else {
    application.service = services.filter(
      (service) => service?.$?.['android:name'] !== SERVICE_NAME
    );
  }

  return manifest;
}

function applyBankCaptureGradleProperty(properties, enabled) {
  const result = (properties || []).filter(
    (item) => !(item?.type === 'property' && item.key === GRADLE_PROPERTY)
  );
  result.push({
    type: 'property',
    key: GRADLE_PROPERTY,
    value: enabled ? 'true' : 'false',
  });
  return result;
}

function withBankNotificationListener(config, props) {
  const enabled = resolveEnabled(props);

  const withManifest = withAndroidManifest(config, (manifestConfig) => {
    manifestConfig.modResults = applyBankCaptureService(
      manifestConfig.modResults,
      enabled
    );
    return manifestConfig;
  });

  return withGradleProperties(withManifest, (gradleConfig) => {
    gradleConfig.modResults = applyBankCaptureGradleProperty(
      gradleConfig.modResults,
      enabled
    );
    return gradleConfig;
  });
}

module.exports = createRunOncePlugin(
  withBankNotificationListener,
  'with-bank-notification-listener',
  '1.1.0'
);
module.exports.SERVICE_NAME = SERVICE_NAME;
module.exports.GRADLE_PROPERTY = GRADLE_PROPERTY;
module.exports.resolveEnabled = resolveEnabled;
module.exports.createBankCaptureService = createBankCaptureService;
module.exports.applyBankCaptureService = applyBankCaptureService;
module.exports.applyBankCaptureGradleProperty = applyBankCaptureGradleProperty;
module.exports.withBankNotificationListener = withBankNotificationListener;
