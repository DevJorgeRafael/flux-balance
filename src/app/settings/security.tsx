import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import EyeOff from 'lucide-react-native/icons/eye-off';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import type { LucideIcon } from 'lucide-react-native';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { Card } from '@/components/ui/Card';
import { spacing, useColors, useInsets, useThemeMode } from '@/components/ui/theme';
import type { TranslationKey } from '@/core/i18n/translations';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  saveScreenCaptureProtectionPreference,
  saveSecurityLockPreference,
} from '@/core/preferences/preferencesStorage';
import type { LockAvailability } from '@/core/security/lockAvailability';
import { getLockAvailability } from '@/core/security/lockService';
import { useLockStore } from '@/store/lockStore';

interface ToggleRowProps {
  icon: LucideIcon;
  title: TranslationKey;
  value: boolean;
  isLast?: boolean;
  onToggle: () => void;
}

function ToggleRow({ icon: Icon, title, value, isLast, onToggle }: ToggleRowProps) {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const { t } = useTranslation();
  const offTrackColor = isDark ? colors.surfaceMuted : colors.controlTrack;
  const offThumbColor = isDark ? colors.text : colors.surface;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={t(title)}
      style={({ pressed }) => [
        styles.row,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        <Icon size={18} color={colors.primaryText} strokeWidth={2.2} />
      </View>

      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{t(title)}</Text>
        <Text style={[styles.rowDescription, { color: colors.textLight }]}>
          {value ? t('appLockOn') : t('appLockOff')}
        </Text>
      </View>

      <View
        style={[
          styles.switchTrack,
          {
            backgroundColor: value ? colors.primaryText : offTrackColor,
            borderColor: value ? colors.primaryText : colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.switchThumb,
            {
              backgroundColor: value ? colors.onPrimary : offThumbColor,
              borderColor: value ? colors.primaryText : colors.border,
              transform: [{ translateX: value ? 16 : 0 }],
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

export default function SecuritySettingsScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const enabled = useLockStore((state) => state.enabled);
  const captureProtection = useLockStore((state) => state.captureProtection);
  const setEnabled = useLockStore((state) => state.setEnabled);
  const setCaptureProtection = useLockStore((state) => state.setCaptureProtection);
  const [availability, setAvailability] = useState<LockAvailability | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      void getLockAvailability().then((result) => {
        if (!cancelled) setAvailability(result);
      });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  const handleLockToggle = useCallback(async () => {
    if (enabled) {
      const confirmed = await appConfirm({
        title: t('lockDisableTitle'),
        message: t('lockDisableMessage'),
        confirmText: t('appLockOff'),
        cancelText: t('cancel'),
        destructive: true,
      });
      if (!confirmed) return;
    } else if (availability !== 'available') {
      appAlert({
        type: 'info',
        title: t('lockUnavailableTitle'),
        message: t('lockUnavailableMessage'),
        buttons: [{ text: t('accept') }],
      });
      return;
    }

    const next = !enabled;

    try {
      await saveSecurityLockPreference(next);
      setEnabled(next);
      appAlert({
        type: 'success',
        title: t(next ? 'lockEnabledTitle' : 'lockDisabledTitle'),
        message: t(next ? 'lockEnabledMessage' : 'lockDisabledMessage'),
        buttons: [{ text: t('accept') }],
      });
    } catch {
      appAlert({
        type: 'error',
        title: t('error'),
        message: t('lockToggleError'),
        buttons: [{ text: t('accept') }],
      });
    }
  }, [availability, enabled, setEnabled, t]);

  const handleCaptureToggle = useCallback(async () => {
    const next = !captureProtection;

    try {
      await saveScreenCaptureProtectionPreference(next);
      setCaptureProtection(next);
      appAlert({
        type: 'success',
        title: t(next ? 'antiCaptureEnabledTitle' : 'antiCaptureDisabledTitle'),
        message: t(next ? 'antiCaptureEnabledMessage' : 'antiCaptureDisabledMessage'),
        buttons: [{ text: t('accept') }],
      });
    } catch {
      appAlert({
        type: 'error',
        title: t('error'),
        message: t('lockToggleError'),
        buttons: [{ text: t('accept') }],
      });
    }
  }, [captureProtection, setCaptureProtection, t]);

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('goBack')}
          hitSlop={8}
          style={({ pressed }) => [
            styles.roundButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <ArrowLeft size={20} color={colors.text} strokeWidth={2.5} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {t('security')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.intro, { color: colors.textLight }]}>
          {t('appLockDescription')}
        </Text>

        <Card style={styles.card}>
          <ToggleRow
            icon={ShieldCheck}
            title="appLock"
            value={enabled}
            onToggle={() => void handleLockToggle()}
          />
          <ToggleRow
            icon={EyeOff}
            title="antiCapture"
            value={captureProtection}
            isLast
            onToggle={() => void handleCaptureToggle()}
          />
        </Card>

        {availability !== null && availability !== 'available' ? (
          <Text style={[styles.warning, { color: colors.errorText }]}>
            {t('lockUnavailableMessage')}
          </Text>
        ) : null}

        <Text style={[styles.note, { color: colors.textLight }]}>
          {t('lockPrivacyNote')}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    marginHorizontal: spacing.md,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  headerSpacer: { width: 40 },
  pressed: { opacity: 0.7 },
  content: { padding: spacing.lg, gap: spacing.md },
  intro: { fontSize: 13, lineHeight: 19 },
  card: { paddingHorizontal: spacing.md },
  row: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: '800' },
  rowDescription: { fontSize: 12 },
  switchTrack: {
    width: 46,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
  },
  warning: { fontSize: 12, lineHeight: 18 },
  note: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
