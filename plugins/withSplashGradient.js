const fs = require('fs/promises');
const path = require('path');
const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidStyles,
  withDangerousMod,
} = require('expo/config-plugins');

const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles;

const DRAWABLE_NAME = 'splashscreen_gradient';
const DRAWABLE_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient
    android:type="linear"
    android:angle="270"
    android:startColor="#1e5ae6"
    android:centerColor="#1642af"
    android:endColor="#0e2a78" />
</shape>
`;
const SPLASH_THEME = {
  name: 'Theme.App.SplashScreen',
  parent: 'Theme.SplashScreen',
};

function applyGradientStyles(styles) {
  let next = assignStylesValue(styles, {
    add: true,
    parent: getAppThemeGroup(),
    name: 'android:windowBackground',
    value: `@drawable/${DRAWABLE_NAME}`,
  });

  next = assignStylesValue(next, {
    add: true,
    parent: SPLASH_THEME,
    name: 'android:windowBackground',
    value: `@drawable/${DRAWABLE_NAME}`,
  });

  next = assignStylesValue(next, {
    add: true,
    parent: SPLASH_THEME,
    name: 'windowSplashScreenAnimatedIcon',
    value: '@android:color/transparent',
  });

  return assignStylesValue(next, {
    add: true,
    parent: SPLASH_THEME,
    name: 'windowSplashScreenIconBackgroundColor',
    value: '@android:color/transparent',
  });
}

function withSplashGradientDrawable(config) {
  return withDangerousMod(config, [
    'android',
    async (configWithMod) => {
      const resDir = path.join(
        configWithMod.modRequest.platformProjectRoot,
        'app/src/main/res'
      );
      const targetDir = path.join(resDir, 'drawable');
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(
        path.join(targetDir, `${DRAWABLE_NAME}.xml`),
        DRAWABLE_XML,
        'utf8'
      );
      await Promise.all(
        ['drawable-nodpi', 'drawable-mdpi', 'drawable-hdpi', 'drawable-xhdpi'].map(
          (dir) =>
            fs.rm(path.join(resDir, dir, `${DRAWABLE_NAME}.png`), {
              force: true,
            })
        )
      );
      return configWithMod;
    },
  ]);
}

function withSplashGradient(config) {
  return withSplashGradientDrawable(
    withAndroidStyles(config, (configWithStyles) => {
      configWithStyles.modResults = applyGradientStyles(configWithStyles.modResults);
      return configWithStyles;
    })
  );
}

module.exports = createRunOncePlugin(
  withSplashGradient,
  'with-splash-gradient',
  '1.0.0'
);
module.exports.applyGradientStyles = applyGradientStyles;
module.exports.DRAWABLE_NAME = DRAWABLE_NAME;
module.exports.DRAWABLE_XML = DRAWABLE_XML;
