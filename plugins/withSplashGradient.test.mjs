import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const {
  applyGradientStyles,
  DRAWABLE_NAME,
  DRAWABLE_XML,
} = require('./withSplashGradient.js');

function item(xml, parentName, itemName) {
  const parent = xml.resources.style.find((style) => style.$?.name === parentName);
  return parent?.item?.find((entry) => entry.$?.name === itemName)?._;
}

function baseStyles() {
  return {
    resources: {
      style: [
        {
          $: {
            name: 'AppTheme',
            parent: 'Theme.AppCompat.DayNight.NoActionBar',
          },
          item: [
            {
              $: { name: 'android:windowBackground' },
              _: '@color/activityBackground',
            },
          ],
        },
        {
          $: { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' },
          item: [
            {
              $: { name: 'windowSplashScreenBackground' },
              _: '@color/splashscreen_background',
            },
            {
              $: { name: 'windowSplashScreenAnimatedIcon' },
              _: '@drawable/splashscreen_logo',
            },
            { $: { name: 'postSplashScreenTheme' }, _: '@style/AppTheme' },
          ],
        },
      ],
    },
  };
}

test('el plugin pone el degradado como fondo de la ventana y del splash', () => {
  const result = applyGradientStyles(baseStyles());

  assert.equal(
    item(result, 'AppTheme', 'android:windowBackground'),
    `@drawable/${DRAWABLE_NAME}`
  );
  assert.equal(
    item(result, 'Theme.App.SplashScreen', 'android:windowBackground'),
    `@drawable/${DRAWABLE_NAME}`
  );
  assert.equal(
    item(result, 'Theme.App.SplashScreen', 'windowSplashScreenBackground'),
    '@color/splashscreen_background'
  );
  assert.equal(
    item(result, 'Theme.App.SplashScreen', 'windowSplashScreenAnimatedIcon'),
    '@android:color/transparent'
  );
  assert.equal(
    item(
      result,
      'Theme.App.SplashScreen',
      'windowSplashScreenIconBackgroundColor'
    ),
    '@android:color/transparent'
  );
});

test('el plugin es idempotente y conserva postSplashScreenTheme', () => {
  const once = applyGradientStyles(baseStyles());
  const twice = applyGradientStyles(once);

  const splash = twice.resources.style.find(
    (style) => style.$.name === 'Theme.App.SplashScreen'
  );
  assert.equal(
    splash.item.filter((entry) => entry.$.name === 'windowSplashScreenBackground')
      .length,
    1
  );
  assert.equal(item(twice, 'Theme.App.SplashScreen', 'postSplashScreenTheme'), '@style/AppTheme');
});

test('el drawable sigue los colores del degradado JS', () => {
  assert.match(DRAWABLE_XML, /android:type="linear"/);
  assert.match(DRAWABLE_XML, /android:startColor="#1e5ae6"/);
  assert.match(DRAWABLE_XML, /android:centerColor="#1642af"/);
  assert.match(DRAWABLE_XML, /android:endColor="#0e2a78"/);
});
