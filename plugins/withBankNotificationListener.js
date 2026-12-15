const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidManifest,
  withGradleProperties,
} = require('expo/config-plugins');

const SERVICE_NAME = 'expo.modules.fluxbankcapture.BankNotificationListenerService';
const GRADLE_PROPERTY = 'fluxBankCaptureEnabled';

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

function applyBankCaptureService(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const services = application.service || [];
  const present = services.some(
    (service) => service?.$?.['android:name'] === SERVICE_NAME
  );

  if (!present) services.push(createBankCaptureService());
  application.service = services;
  return manifest;
}

function applyBankCaptureGradleProperty(properties) {
  const result = (properties || []).filter(
    (item) => !(item?.type === 'property' && item.key === GRADLE_PROPERTY)
  );
  result.push({
    type: 'property',
    key: GRADLE_PROPERTY,
    value: 'true',
  });
  return result;
}

function withBankNotificationListener(config) {
  const withManifest = withAndroidManifest(config, (manifestConfig) => {
    manifestConfig.modResults = applyBankCaptureService(manifestConfig.modResults);
    return manifestConfig;
  });

  return withGradleProperties(withManifest, (gradleConfig) => {
    gradleConfig.modResults = applyBankCaptureGradleProperty(
      gradleConfig.modResults
    );
    return gradleConfig;
  });
}

module.exports = createRunOncePlugin(
  withBankNotificationListener,
  'with-bank-notification-listener',
  '2.0.0'
);
module.exports.withBankNotificationListener = withBankNotificationListener;
module.exports.SERVICE_NAME = SERVICE_NAME;
module.exports.GRADLE_PROPERTY = GRADLE_PROPERTY;
module.exports.createBankCaptureService = createBankCaptureService;
module.exports.applyBankCaptureService = applyBankCaptureService;
module.exports.applyBankCaptureGradleProperty = applyBankCaptureGradleProperty;
