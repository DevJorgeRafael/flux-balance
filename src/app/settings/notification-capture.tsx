import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { appConfirm } from '@/components/ui/alert/appAlert';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { spacing, useColors, useInsets, useThemeMode } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import {
  CAPTURE_HELP_DISMISSED_KEY,
  isCaptureHelpDismissed,
} from '@/core/preferences/captureHelpPreferences';
import { isCaptureEnabledInBuild } from '@/core/capture/bankCaptureAvailability';
import { useTranslation } from '@/core/i18n/useTranslation';
import { decidePendingNotificationToggle } from '@/core/notifications/pending-notification-toggle';
import { bankCaptureModule } from '@/infrastructure/capture/BankCaptureModule';
import { getAppSetting, setAppSetting } from '@/infrastructure/database/appSettings';
import { SqliteCaptureRuleRepository } from '@/infrastructure/repositories';
import { ExpoPendingNotificationGateway } from '@/infrastructure/notifications/ExpoPendingNotificationGateway';
import { useBankCaptureStore } from '@/store/bankCaptureStore';

const pendingNotificationGateway = new ExpoPendingNotificationGateway();
const captureRuleRepo = new SqliteCaptureRuleRepository();

export default function NotificationCaptureScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeMode();
  const notificationsEnabled = useBankCaptureStore((state) => state.notificationsEnabled);
  const [available, setAvailable] = useState(false);
  const [granted, setGranted] = useState(false);
  const [helpDismissed, setHelpDismissed] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void useBankCaptureStore.getState().load();
      Promise.all([
        Promise.resolve().then(async () => ({
          isAvailable: bankCaptureModule.isAvailable(),
          isGranted: bankCaptureModule.isAccessGranted(),
          rules: await captureRuleRepo.getAll(),
        })),
        getAppSetting(CAPTURE_HELP_DISMISSED_KEY)
          .then(isCaptureHelpDismissed)
          .catch(() => false),
      ])
        .then(([status, dismissed]) => {
          if (!active) return;
          setAvailable(
            isCaptureEnabledInBuild({
              rules: status.rules,
              isDebug: Boolean(__DEV__),
              nativeAvailable: status.isAvailable,
              accessGranted: true,
            })
          );
          setGranted(status.isGranted);
          setHelpDismissed(dismissed);
        })
        .catch((error) => {
          console.error('Error al consultar captura de notificaciones:', error);
          if (active) setHelpDismissed(false);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleDismissHelp = useCallback(async () => {
    setHelpDismissed(true);
    try {
      await setAppSetting(CAPTURE_HELP_DISMISSED_KEY, '1');
    } catch (error) {
      console.error('Error al guardar aviso de captura:', error);
    }
  }, []);

  const handleToggle = useCallback(async () => {
    const result = await decidePendingNotificationToggle(
      !notificationsEnabled,
      pendingNotificationGateway,
      t('pendingNotificationChannelName')
    );
    if (result !== 'denied') {
      await useBankCaptureStore
        .getState()
        .setNotificationsEnabled(result === 'enabled');
      return;
    }

    const confirmed = await appConfirm({
      title: t('pendingNotificationPermissionTitle'),
      message: t('pendingNotificationPermissionMessage'),
      confirmText: t('openSettings'),
      cancelText: t('cancel'),
    });
    if (confirmed) void Linking.openSettings();
  }, [notificationsEnabled, t]);

  const offTrackColor = isDark ? colors.surfaceMuted : colors.controlTrack;
  const offThumbColor = isDark ? colors.text : colors.surface;
  const statusKey = !available
    ? 'notificationCaptureStatusUnavailable'
    : granted
      ? 'notificationCaptureStatusGranted'
      : 'notificationCaptureStatusDenied';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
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
          {t('notificationCaptureTitle')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContent>
          <Text style={[styles.intro, { color: colors.textLight }]}>
            {t('notificationCaptureIntro')}
          </Text>
          <Card style={styles.card}>
            <Text style={[styles.status, { color: colors.text }]}>{t(statusKey)}</Text>
            <Pressable
              onPress={() => {
                void handleToggle();
              }}
              accessibilityRole="switch"
              accessibilityState={{ checked: notificationsEnabled, disabled: !available }}
              accessibilityLabel={t('pendingNotificationsToggle')}
              disabled={!available}
              style={[styles.toggleRow, { borderTopColor: colors.border }]}
            >
              <View style={styles.toggleText}>
                <Text style={[styles.toggleTitle, { color: colors.text }]}>
                  {t('pendingNotificationsToggle')}
                </Text>
                <Text style={[styles.note, { color: colors.textLight }]}>
                  {t('pendingNotificationsHint')}
                </Text>
              </View>
              <View
                style={[
                  styles.switchTrack,
                  {
                    backgroundColor: notificationsEnabled
                      ? colors.primaryText
                      : offTrackColor,
                    borderColor: notificationsEnabled
                      ? colors.primaryText
                      : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    {
                      backgroundColor: notificationsEnabled
                        ? colors.onPrimary
                        : offThumbColor,
                      borderColor: notificationsEnabled
                        ? colors.primaryText
                        : colors.border,
                      transform: [{ translateX: notificationsEnabled ? 16 : 0 }],
                    },
                  ]}
                />
              </View>
            </Pressable>
            {available && !granted ? (
              <Button
                title={t('notificationCaptureOpenSettings')}
                onPress={() => bankCaptureModule.openAccessSettings()}
                style={styles.action}
              />
            ) : null}
          </Card>
          <Text style={[styles.noteBelow, { color: colors.textLight }]}>
            {t('notificationCaptureNoSms')}
          </Text>
          {helpDismissed === false ? (
            <Card style={styles.card}>
              <Text style={[styles.toggleTitle, { color: colors.text }]}>
                {t('captureHelpTitle')}
              </Text>
              <Text style={[styles.note, { color: colors.textLight }]}>
                {t('captureHelpBody')}
              </Text>
              <Button
                title={t('understood')}
                onPress={handleDismissHelp}
                variant="ghost"
                size="sm"
                style={styles.helpButton}
              />
            </Card>
          ) : null}
        </ResponsiveContent>
      </ScrollView>
      <BottomFade />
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
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  intro: { fontSize: 14, marginBottom: spacing.md, lineHeight: 20 },
  card: { marginBottom: spacing.md, padding: spacing.lg },
  status: { fontSize: 15, fontWeight: '800' },
  note: { fontSize: 13, lineHeight: 19, marginTop: spacing.xs },
  noteBelow: { fontSize: 13, textAlign: 'center', marginBottom: spacing.lg },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  toggleText: { flex: 1 },
  toggleTitle: { fontSize: 14, fontWeight: '800' },
  switchTrack: {
    width: 46,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: { width: 22, height: 22, borderRadius: 11, borderWidth: 1 },
  action: { marginTop: spacing.md },
  helpButton: { alignSelf: 'flex-start', marginTop: spacing.sm },
});
