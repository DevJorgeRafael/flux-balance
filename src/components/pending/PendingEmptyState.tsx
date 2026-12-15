import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Inbox from 'lucide-react-native/icons/inbox';
import { Button } from '@/components/ui/atoms/Button';
import { Card } from '@/components/ui/Card';
import { spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface PendingEmptyStateProps {
  onImport: () => void;
  onCapture: () => void;
  onHelp: () => void;
}

export function PendingEmptyState({
  onImport,
  onCapture,
  onHelp,
}: PendingEmptyStateProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <Card style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        <Inbox size={28} color={colors.primaryText} strokeWidth={1.8} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{t('pendingEmptyTitle')}</Text>
      <Text style={[styles.hint, { color: colors.textLight }]}>
        {t('pendingEmptyOnboardingHint')}
      </Text>

      <Button
        title={t('importMovementsAction')}
        variant="primary"
        onPress={onImport}
        style={styles.primaryAction}
      />
      <Button
        title={t('notificationCaptureTitle')}
        variant="outline"
        onPress={onCapture}
        style={styles.secondaryAction}
      />
      <Button
        title={t('pendingHowItWorks')}
        variant="link"
        size="sm"
        onPress={onHelp}
        style={styles.helpAction}
      />

      <Text style={[styles.note, { color: colors.textLight }]}>
        {t('pendingBackupNote')}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  hint: {
    maxWidth: 320,
    marginTop: spacing.sm,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  primaryAction: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
  },
  secondaryAction: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
  helpAction: {
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  note: {
    marginTop: spacing.lg,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
});
