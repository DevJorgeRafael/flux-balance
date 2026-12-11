import React from 'react';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';
import Inbox from 'lucide-react-native/icons/inbox';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/components/ui/theme';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { useTranslation } from '@/core/i18n/useTranslation';
import { usePendingCount } from '@/hooks/usePendingCount';

export function PendingHomeCard() {
  const { t } = useTranslation();
  const count = usePendingCount();

  return (
    <Card style={styles.card}>
      <SettingsRow
        icon={Inbox}
        label={t('pendingMovements')}
        value={count > 0 ? t('pendingCountMany', { count }) : '0'}
        showChevron
        isLast
        onPress={() => router.push('/pending')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
});
