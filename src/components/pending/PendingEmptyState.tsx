import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Inbox from 'lucide-react-native/icons/inbox';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/ui/organisms/EmptyState';
import { fontSize, lineHeight, spacing, useColors } from '@/components/ui/theme';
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
    <EmptyState
      icon={<Inbox size={28} color={colors.primaryText} strokeWidth={1.8} />}
      title={t('pendingEmptyTitle')}
      hint={t('pendingEmptyOnboardingHint')}
      actions={
        <>
          <Button title={t('importMovementsAction')} onPress={onImport} />
          <Button
            title={t('notificationCaptureTitle')}
            variant="outline"
            onPress={onCapture}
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
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  helpAction: {
    alignSelf: 'center',
  },
  note: {
    marginTop: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    textAlign: 'center',
  },
});
