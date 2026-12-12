import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { spacing, useColors, useInsets, useThemeMode } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import { useTranslation } from '@/core/i18n/useTranslation';
import { bankCaptureModule } from '@/infrastructure/capture/BankCaptureModule';
import { useBankCaptureStore } from '@/store/bankCaptureStore';

export default function NotificationCaptureScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeMode();
  const notificationsEnabled = useBankCaptureStore((state) => state.notificationsEnabled);
  const [available, setAvailable] = useState(false);
  const [granted, setGranted] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void useBankCaptureStore.getState().load();
      Promise.resolve()
        .then(() => {
          const isAvailable = bankCaptureModule.isAvailable();
          const isGranted = bankCaptureModule.isAccessGranted();
          if (active) {
            setAvailable(isAvailable);
            setGranted(isGranted);
          }
        })
        .catch((error) => {
          console.error('Error al consultar acceso a notificaciones:', error);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const offTrackColor = isDark ? colors.surfaceMuted : colors.controlTrack;
  const offThumbColor = isDark ? colors.text : colors.surface;
  const statusKey = !available
    ? 'notificationCaptureStatusUnavailable'
    : granted
      ? 'notificationCaptureStatusGranted'
      : 'notificationCaptureStatusDenied';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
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
          <Text style={[styles.title, { color: colors.text }]}>
            {t('notificationCaptureTitle')}
          </Text>
          <Card style={styles.card}>
            <Text style={[styles.intro, { color: colors.textLight }]}>
              {t('notificationCaptureIntro')}
            </Text>
            <Text style={[styles.status, { color: colors.text }]}>{t(statusKey)}</Text>
            <Text style={[styles.note, { color: colors.textLight }]}>
              {t('notificationCaptureNoSms')}
            </Text>
            <Pressable
              onPress={() =>
                void useBankCaptureStore
                  .getState()
                  .setNotificationsEnabled(!notificationsEnabled)
              }
              accessibilityRole="switch"
              accessibilityState={{ checked: notificationsEnabled }}
              accessibilityLabel={t('pendingNotificationsToggle')}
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
          <Card style={styles.card}>
            <Text style={[styles.toggleTitle, { color: colors.text }]}>
              {t('miuiHelpTitle')}
            </Text>
            <Text style={[styles.intro, { color: colors.textLight }]}>
              {t('miuiHelpBody')}
            </Text>
          </Card>
        </ResponsiveContent>
      </ScrollView>
      <BottomFade />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.md },
  card: { marginBottom: spacing.lg },
  intro: { fontSize: 14, marginBottom: spacing.md },
  status: { fontSize: 15, fontWeight: '800' },
  note: { fontSize: 13, marginTop: spacing.sm },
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
  action: { marginTop: spacing.lg },
});
