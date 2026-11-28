import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import { Button } from '@/components/ui/atoms/Button';
import { radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import type { TranslationKey } from '@/core/i18n/translations';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { LockError } from '@/core/security/lockError';

const ERROR_KEYS: Record<LockError, TranslationKey> = {
  cancelled: 'unlockErrorCancelled',
  unavailable: 'unlockErrorUnavailable',
  lockout: 'unlockErrorLockout',
  failed: 'unlockErrorFailed',
  unknown: 'unlockErrorUnknown',
};

interface UnlockScreenProps {
  error: LockError | null;
  isAuthenticating: boolean;
  onUnlock: () => void;
}

export function UnlockScreen({ error, isAuthenticating, onUnlock }: UnlockScreenProps) {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
          <LockKeyhole size={34} color={colors.primaryText} strokeWidth={2} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{t('unlockTitle')}</Text>
        <Text style={[styles.message, { color: colors.textLight }]}>
          {t('unlockMessage')}
        </Text>

        {error ? (
          <Text style={[styles.error, { color: colors.errorText }]}>
            {t(ERROR_KEYS[error])}
          </Text>
        ) : null}

        <Button
          title={t('unlockAction')}
          onPress={onUnlock}
          loading={isAuthenticating}
          disabled={isAuthenticating}
          size="lg"
          style={styles.button}
        />

        <Text style={[styles.hint, { color: colors.textLight }]}>{t('unlockHint')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  error: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: spacing.sm,
  },
  button: {
    width: '100%',
    marginTop: spacing.lg,
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: spacing.sm,
  },
});
