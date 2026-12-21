import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

const TRANSACTION_ROWS = [0, 1, 2, 3];

function FlowSkeleton() {
  return (
    <View style={styles.flowItem}>
      <Skeleton width={24} height={24} cornerRadius={radius.full} />
      <View style={styles.flowText}>
        <Skeleton width={64} height={11} />
        <Skeleton width={82} height={14} style={styles.flowValue} />
      </View>
    </View>
  );
}

/**
 * AccountDetailSkeleton
 * Loading placeholder for the account detail screen (the "View history"
 * destination), mirroring its real layout —header, hero with the flows card,
 * history title, filter pills and transaction rows— so the screen appears
 * already shaped instead of showing a bare spinner. The bars are the shared
 * `Skeleton` pulses, whose colour resolves from the theme, so they read in
 * both light and dark. The conditional projection card is not sketched: it
 * only exists for flexible/fixed-term accounts.
 */
export function AccountDetailSkeleton() {
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();

  return (
    <View
      style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <IconButton
          icon={<ChevronLeft size={22} color={colors.text} strokeWidth={2.2} />}
          accessibilityLabel={t('goBack')}
          onPress={() => router.back()}
        />
        <View style={styles.headerTitle}>
          <Skeleton width={150} height={20} />
        </View>
        <View style={styles.headerRight}>
          <Skeleton width={24} height={24} cornerRadius={radius.full} />
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.hero}>
          <Skeleton width={92} height={12} />
          <Skeleton width={220} height={44} style={styles.heroBalance} />
          <Card style={styles.flowsCard}>
            <FlowSkeleton />
            <View style={[styles.flowDivider, { backgroundColor: colors.border }]} />
            <FlowSkeleton />
          </Card>
        </View>

        <View style={styles.historyHeader}>
          <Skeleton width={140} height={18} />
          <Skeleton width={86} height={12} />
        </View>

        <View style={styles.filterPills}>
          <Skeleton width={98} height={44} cornerRadius={radius.xl} />
          <Skeleton width={88} height={44} cornerRadius={radius.xl} />
          <Skeleton width={88} height={44} cornerRadius={radius.xl} />
        </View>

        <Card>
          {TRANSACTION_ROWS.map((row) => (
            <View key={row} style={styles.transactionRow}>
              <Skeleton width={36} height={36} cornerRadius={radius.full} />
              <View style={styles.transactionText}>
                <Skeleton width="72%" height={14} />
                <Skeleton width="48%" height={10} style={styles.transactionMeta} />
              </View>
              <Skeleton width={62} height={15} />
            </View>
          ))}
        </Card>
      </View>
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
  headerTitle: { flex: 1, alignItems: 'center', marginHorizontal: spacing.md },
  headerRight: { width: 40, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: spacing.sm },
  hero: { paddingVertical: 12, marginBottom: 20, alignItems: 'center' },
  heroBalance: { marginTop: 14, marginBottom: 20 },
  flowsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    width: '100%',
  },
  flowItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  flowText: { gap: 4 },
  flowValue: { marginTop: 2 },
  flowDivider: { width: 1, height: 28, marginHorizontal: 12 },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  filterPills: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  transactionText: { flex: 1, gap: 3 },
  transactionMeta: { marginTop: 2 },
});
