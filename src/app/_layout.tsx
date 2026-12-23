import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, router } from 'expo-router';
import { Stack } from 'expo-router/js-stack';
import { isRunningInExpoGo } from 'expo';
import { Easing, LogBox, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SystemUI from 'expo-system-ui';
import * as DevClient from 'expo-dev-client';
import * as SplashScreen from 'expo-splash-screen';

import { StatusBar } from 'expo-status-bar';
import { AlertHost } from '@/components/ui/alert/AlertHost';
import { UndoToastHost } from '@/components/ui/alert/UndoToastHost';
import { setFeedbackMode } from '@/components/ui/feedback/feedback';
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary';
import { FatalErrorScreen } from '@/components/errors/FatalErrorScreen';
import {
  UIProvider,
  duration,
  useColors,
  useReduceMotion,
  useThemeMode,
  type EdgeInsets,
  type Labels,
  type ThemeMode,
} from '@/components/ui/theme';
import { initDatabase } from '@/infrastructure/database/db';
import { DashboardProvider } from '@/context/DashboardContext';
import { SplashTransition } from '@/components/splash/SplashTransition';
import { CategoryCreationNavigator } from '@/components/navigation/CategoryCreationNavigator';
import { HomePrewarm } from '@/components/navigation/HomePrewarm';
import { installPerformanceInstrumentation } from '@/components/navigation/performanceMetrics';
import { AppLockGate } from '@/components/security/AppLockGate';
import { useHomeCardsStore } from '@/store/homeCardsStore';
import { useLockStore } from '@/store/lockStore';
import { SPLASH_NATIVE_FADE_MS } from '@/components/splash/splashTiming';
import { useTranslation } from '@/core/i18n/useTranslation';
import { loadStoredCurrency } from '@/core/currency/useCurrency';
import { runStartup } from '@/core/services/startup';
import {
  loadStoredPreferences,
  saveHomeCardPreference,
  saveThemePreference,
  type StoredPreferences,
} from '@/core/preferences/preferencesStorage';
import { HOME_CARD_KEYS } from '@/core/preferences/preferences';
import { useThemePreferenceStore } from '@/store/themePreferenceStore';
import { useLanguagePreferenceStore } from '@/store/languagePreferenceStore';
import { useCurrencyStore } from '@/store/currencyStore';

// Generoso a propósito: solo debe atrapar cuelgues reales. En Expo Go la
// primera inicialización tras una migración pesada (p. ej. el backfill de
// saldos residuales de la 011, fila por fila) supera los 8 s en el hilo JS;
// marcar error ahí descartaba el éxito tardío y obligaba a reintentar, con
// el splash remontado y la moneda cayendo otra vez en cada intento.
const STARTUP_TIMEOUT_MS = 30000;
const STACK_OPEN_MS = 380;
const STACK_CLOSE_MS = 340;
const STACK_EASING = Easing.bezier(0.23, 1, 0.32, 1);

const STACK_TRANSITION_SPEC = {
  open: { animation: 'timing', config: { duration: STACK_OPEN_MS, easing: STACK_EASING } },
  close: { animation: 'timing', config: { duration: STACK_CLOSE_MS, easing: STACK_EASING } },
} as const;

const REDUCED_STACK_TRANSITION_SPEC = {
  open: { animation: 'timing', config: { duration: duration.fast, easing: STACK_EASING } },
  close: { animation: 'timing', config: { duration: duration.fast, easing: STACK_EASING } },
} as const;

const ReminderNotificationsProvider = lazy(() =>
  import('@/context/ReminderNotificationsProvider').then((module) => ({
    default: module.ReminderNotificationsProvider,
  }))
);

const BankCaptureProvider = lazy(() =>
  import('@/context/BankCaptureProvider').then((module) => ({
    default: module.BankCaptureProvider,
  }))
);

function cleanupExportCacheInBackground() {
  void import('@/infrastructure/backup/exportCache')
    .then((module) => module.cleanupExportCache())
    .catch(() => {});
}

if (!isRunningInExpoGo()) {
  SplashScreen.setOptions({ duration: SPLASH_NATIVE_FADE_MS, fade: false });
}
SplashScreen.preventAutoHideAsync();

LogBox.ignoreLogs(['[Reanimated] Dependencies should only be used on the web']);

if (__DEV__) installPerformanceInstrumentation();

type StartupPreferences = StoredPreferences & { currency: string };

function applyStartupPreferences(preferences: StartupPreferences): void {
  useThemePreferenceStore.getState().setPreference(preferences.themePreference);
  useLanguagePreferenceStore.getState().setPreference(preferences.languagePreference);
  setFeedbackMode(preferences.feedbackPreference);
  useCurrencyStore.getState().setCode(preferences.currency);
  useHomeCardsStore.getState().hydrate(preferences.homeCardVisibility);
  useLockStore
    .getState()
    .hydrate(
      preferences.securityLockEnabled,
      preferences.screenCaptureProtectionEnabled
    );
}

function LocalizedUIProvider({
  children,
  insets,
  mode,
  onModeChange,
}: {
  children: React.ReactNode;
  insets: EdgeInsets;
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
}) {
  const { language, t } = useTranslation();

  const labels = useMemo<Partial<Labels>>(() => {
    const locale = language === 'es' ? 'es' : 'en';
    const monthFormatter = new Intl.DateTimeFormat(locale, { month: 'long' });
    const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });

    return {
      close: t('close'),
      cancel: t('cancel'),
      confirm: t('done'),
      previousMonth: t('previousMonth'),
      nextMonth: t('nextMonth'),
      months: Array.from({ length: 12 }, (_, month) =>
        monthFormatter.format(new Date(2026, month, 1))
      ),
      weekdaysShort: Array.from({ length: 7 }, (_, day) =>
        weekdayFormatter.format(new Date(2026, 0, 4 + day))
      ),
      selectDate: t('selectDate'),
      timeHour: t('timeHour'),
      timeMinute: t('timeMinute'),
      am: t('am'),
      pm: t('pm'),
      timeUnselected: t('timeUnselected'),
    };
  }, [language, t]);

  return (
    <UIProvider
      insets={insets}
      mode={mode}
      onModeChange={onModeChange}
      labels={labels}
    >
      {children}
    </UIProvider>
  );
}

function RootNavigator({
  preferences,
  startupReady,
}: {
  preferences: StartupPreferences | null;
  startupReady: boolean;
}) {
  const insets = useSafeAreaInsets();
  const themePreference = useThemePreferenceStore((state) => state.preference);
  const setThemePreference = useThemePreferenceStore((state) => state.setPreference);
  const setLanguagePreference = useLanguagePreferenceStore(
    (state) => state.setPreference
  );
  const setCurrencyCode = useCurrencyStore((state) => state.setCode);

  useEffect(() => {
    if (!preferences) return;
    setThemePreference(preferences.themePreference);
  }, [preferences, setThemePreference]);

  useEffect(() => {
    if (!preferences) return;
    setLanguagePreference(preferences.languagePreference);
  }, [preferences, setLanguagePreference]);

  useEffect(() => {
    if (!preferences) return;
    setCurrencyCode(preferences.currency);
  }, [preferences, setCurrencyCode]);

  useEffect(() => {
    if (!preferences) return;
    useHomeCardsStore.getState().hydrate(preferences.homeCardVisibility);
  }, [preferences]);

  useEffect(() => {
    if (!preferences) return;
    useLockStore
      .getState()
      .hydrate(
        preferences.securityLockEnabled,
        preferences.screenCaptureProtectionEnabled
      );
  }, [preferences]);

  useEffect(() => {
    let previous = useHomeCardsStore.getState().visibility;
    return useHomeCardsStore.subscribe((state) => {
      const next = state.visibility;
      for (const key of HOME_CARD_KEYS) {
        if (next[key] !== previous[key]) {
          void saveHomeCardPreference(key, next[key]).catch((error) => {
            console.error('Error saving home card preference:', error);
          });
        }
      }
      previous = next;
    });
  }, []);

  const handleModeChange = useCallback(
    (mode: ThemeMode) => {
      setThemePreference(mode);
      void saveThemePreference(mode).catch((error) => {
        console.error('Error saving theme preference:', error);
      });
    },
    [setThemePreference]
  );

  return (
    <LocalizedUIProvider
      insets={insets}
      mode={themePreference}
      onModeChange={handleModeChange}
    >
      <RootWithTheme preferences={preferences} startupReady={startupReady} />
    </LocalizedUIProvider>
  );
}

function RootWithTheme({
  preferences,
  startupReady,
}: {
  preferences: StartupPreferences | null;
  startupReady: boolean;
}) {
  const { isDark } = useThemeMode();
  const colors = useColors();
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  const baseNavigationTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseNavigationTheme,
    colors: {
      ...baseNavigationTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.error,
    },
  };

  return (
    <>
      <AlertHost />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ThemeProvider value={navigationTheme}>
        <DashboardProvider>
          <HomePrewarm />
          <SplashTransition startupReady={startupReady}>
            {preferences ? (
              <AppLockGate startupReady={startupReady}>
                <Suspense fallback={null}>
                  <ReminderNotificationsProvider>
                    <BankCaptureProvider>
                      <GestureHandlerRootView
                        style={{ flex: 1, backgroundColor: colors.background }}
                      >
                        <CategoryCreationNavigator />
                        <Stack
                          screenOptions={{
                            headerShown: false,
                            animation: reduceMotion ? 'fade' : 'slide_from_right',
                            transitionSpec: reduceMotion
                              ? REDUCED_STACK_TRANSITION_SPEC
                              : STACK_TRANSITION_SPEC,
                            gestureEnabled: true,
                            cardStyle: { backgroundColor: colors.background },
                          }}
                        >
                          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                          </Stack>
                          <UndoToastHost />
                        </GestureHandlerRootView>
                    </BankCaptureProvider>
                  </ReminderNotificationsProvider>
                </Suspense>
              </AppLockGate>
            ) : null}
          </SplashTransition>
        </DashboardProvider>
      </ThemeProvider>
    </>
  );
}

function RootLayoutContent() {
  const [preferences, setPreferences] = useState<StartupPreferences | null>(null);
  const [startupError, setStartupError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!__DEV__) return;
    const timer = setTimeout(() => router.replace('/'), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (__DEV__ && !isRunningInExpoGo()) {
      DevClient.setToolsButtonVisible(false);
      DevClient.hideMenu();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timedOut = false;

    const timeout = setTimeout(() => {
      if (cancelled) return;
      timedOut = true;
      setStartupError(new Error('Startup timed out'));
      setRetrying(false);
    }, STARTUP_TIMEOUT_MS);

    async function prepare() {
      const result = await runStartup({
        cleanup: cleanupExportCacheInBackground,
        initialize: initDatabase,
        loadPreferences: async () => {
          const [storedPreferences, currency] = await Promise.all([
            loadStoredPreferences(),
            loadStoredCurrency(),
          ]);
          return { ...storedPreferences, currency };
        },
      });

      if (cancelled) return;

      clearTimeout(timeout);

      // Un éxito tardío rescata el arranque aunque el timeout ya haya
      // mostrado el error: descartarlo dejaba la pantalla de error puesta
      // hasta reintentar a mano y repetir el splash en el intento.
      if (result.ok) {
        applyStartupPreferences(result.preferences);
        setPreferences(result.preferences);
        setStartupError(null);
      } else if (!timedOut) {
        setStartupError(result.error);
      }
      setRetrying(false);
    }

    void prepare();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [attempt]);

  const handleRetry = useCallback(() => {
    if (retrying) return;
    setRetrying(true);
    setAttempt((value) => value + 1);
  }, [retrying]);

  // El error va como overlay sobre el árbol ya montado, nunca en su lugar:
  // reemplazarlo desmontaba el splash y cada reintento (o rescate tardío)
  // volvía a montar la animación de la moneda desde cero. Así el splash
  // conserva su estado, espera retenido en el 75 % y sale una sola vez.
  return (
    <SafeAreaProvider>
      <RootNavigator
        preferences={preferences}
        startupReady={preferences !== null && !startupError}
      />
      {startupError ? (
        <View style={styles.startupErrorOverlay}>
          <FatalErrorScreen
            kind="startup"
            error={startupError}
            onRetry={handleRetry}
            retrying={retrying}
          />
        </View>
      ) : null}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  startupErrorOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
  },
});

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <RootLayoutContent />
    </AppErrorBoundary>
  );
}
