import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { spacing, useColors, useInsets } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';
import { useTranslation } from '@/core/i18n/useTranslation';
import { bankCaptureModule } from '@/infrastructure/capture/BankCaptureModule';

export default function NotificationCaptureScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const [available, setAvailable] = useState(false);
  const [granted, setGranted] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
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
            {available && !granted ? (
              <Button
                title={t('notificationCaptureOpenSettings')}
                onPress={() => bankCaptureModule.openAccessSettings()}
                style={styles.action}
              />
            ) : null}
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
  action: { marginTop: spacing.lg },
});
