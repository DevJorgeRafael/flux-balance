const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidManifest,
} = require('expo/config-plugins');

const SERVICE_NAME = 'expo.modules.fluxbankcapture.BankNotificationListenerService';

function withBankNotificationListener(config) {
  return withAndroidManifest(config, (manifestConfig) => {
    const application =
      AndroidConfig.Manifest.getMainApplicationOrThrow(manifestConfig.modResults);

    application.service = application.service || [];
    const alreadyPresent = application.service.some(
      (service) => service.$?.['android:name'] === SERVICE_NAME
    );

    if (!alreadyPresent) {
      application.service.push({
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
      });
    }

    return manifestConfig;
  });
}

module.exports = createRunOncePlugin(
  withBankNotificationListener,
  'with-bank-notification-listener',
  '1.0.0'
);
