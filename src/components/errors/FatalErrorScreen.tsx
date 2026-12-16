import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { getLocales } from 'expo-localization';
import * as SplashScreen from 'expo-splash-screen';
import AlertTriangle from 'lucide-react-native/icons/triangle-alert';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Share2 from 'lucide-react-native/icons/share-2';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appAlert } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import {
  darkPalette,
  UIProvider,
  fontSize,
  fontWeight,
  lightPalette,
  lineHeight,
  radius,
  spacing,
} from '@/components/ui/theme';
import type { Language } from '@/core/i18n/translations';
import { translations } from '@/core/i18n/translations';
import { resolveLanguage } from '@/core/preferences/preferences';

interface FatalErrorScreenProps {
  kind: 'startup' | 'unexpected';
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
}

function isUnavailableShareError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'unavailable'
  );
}

function resolveDeviceLanguage(): Language {
  try {
    return resolveLanguage('system', getLocales()[0]?.languageCode);
  } catch {
    return 'en';
  }
}

export function FatalErrorScreen({
  kind,
  error,
  onRetry,
  retrying = false,
}: FatalErrorScreenProps) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkPalette : lightPalette;
  const language = resolveDeviceLanguage();
  const copy = translations[language];
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    SplashScreen.hide();
  }, []);

  const handleShare = useCallback(async () => {
    if (sharing) return;

    setSharing(true);
    try {
      const { shareErrorReport } = await import('@/infrastructure/diagnostics/errorReport');
      await shareErrorReport(error, language, copy.startupErrorReportDialogTitle);
    } catch (shareError) {
      const message = isUnavailableShareError(shareError)
        ? copy.startupErrorReportUnavailable
        : copy.startupErrorReportFailed;
      void appAlert({
        type: 'error',
        title: copy.error,
        message,
        buttons: [{ text: copy.accept }],
      });
    } finally {
      setSharing(false);
    }
  }, [copy, error, language, sharing]);

  const title =
    kind === 'startup' ? copy.startupErrorTitle : copy.startupErrorBoundaryTitle;
  const message =
    kind === 'startup'
      ? copy.startupErrorDatabaseMessage
      : copy.startupErrorBoundaryMessage;

  return (
    <UIProvider insets={insets} mode={scheme === 'dark' ? 'dark' : 'light'}>
      <View
        style={[
          styles.screen,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + spacing.xxxl,
            paddingBottom: insets.bottom + spacing.xxl,
          },
        ]}
      >
        <View style={styles.content}>
          <View style={[styles.iconCircle, { backgroundColor: colors.errorSoft }]}>
            <AlertTriangle color={colors.errorText} size={32} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.textLight }]}>{message}</Text>

          <View style={styles.actions}>
            <Button
              title={retrying ? copy.startupErrorRetrying : copy.startupErrorRetry}
              onPress={onRetry}
              variant="primary"
              disabled={retrying}
              loading={retrying}
              leftIcon={<RefreshCw color={colors.onPrimary} size={18} />}
            />
            <Button
              title={sharing
                ? copy.startupErrorSharingReport
                : copy.startupErrorShareReport}
              onPress={() => void handleShare()}
              variant="surfaceOutline"
              disabled={sharing}
              loading={sharing}
              leftIcon={<Share2 color={colors.primaryText} size={18} />}
            />
          </View>

          <Text style={[styles.hint, { color: colors.textLight }]}>
            {copy.startupErrorReportHint}
          </Text>
        </View>
      </View>
    </UIProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: spacing.xxl,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxl,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontSize: fontSize.md,
    lineHeight: lineHeight.lg,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  actions: {
    width: '100%',
    gap: spacing.md,
  },
  hint: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.md,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
