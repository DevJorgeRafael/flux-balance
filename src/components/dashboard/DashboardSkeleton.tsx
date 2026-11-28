import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { Skeleton } from '@/components/ui/Skeleton';
import { radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';

export function DashboardSkeleton() {
  const colors = useColors();
  const insets = useInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.hero,
          { backgroundColor: colors.primary, paddingTop: insets.top + 24 },
        ]}
      >
        <ResponsiveContent>
          <Skeleton width={170} height={13} cornerRadius={radius.xs} />
          <Skeleton width="72%" height={46} style={styles.balance} />
        </ResponsiveContent>
      </View>

      <View
        style={[
          styles.sheet,
          {
            paddingBottom:
              insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP,
          },
        ]}
      >
        <ResponsiveContent style={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Skeleton width="40%" height={14} />
            <Skeleton width="60%" height={26} style={styles.gap} />
          </View>

          <Skeleton width={130} height={18} style={styles.sectionTitle} />

          <View style={styles.cardsRow}>
            <View style={[styles.card, styles.cardWide, { backgroundColor: colors.surface }]}>
              <Skeleton width="70%" height={16} />
              <Skeleton width="85%" height={24} style={styles.gap} />
            </View>
            <View style={[styles.card, styles.cardWide, { backgroundColor: colors.surface }]}>
              <Skeleton width="60%" height={16} />
              <Skeleton width="75%" height={24} style={styles.gap} />
            </View>
          </View>

          <Skeleton width={150} height={18} style={styles.sectionTitle} />

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {[0, 1, 2, 3].map((row) => (
              <View key={row} style={styles.row}>
                <Skeleton width={36} height={36} cornerRadius={radius.full} />
                <View style={styles.rowText}>
                  <Skeleton width="65%" height={14} />
                  <Skeleton width="45%" height={11} style={styles.gapSmall} />
                </View>
                <Skeleton width={72} height={16} />
              </View>
            ))}
          </View>
        </ResponsiveContent>
      </View>

      <BottomFade />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { paddingBottom: spacing.xxxl },
  balance: { marginTop: spacing.lg },
  sheet: {
    flex: 1,
    marginTop: -spacing.lg,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingTop: spacing.xl,
  },
  content: { gap: spacing.md },
  card: {
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardWide: { width: 250 },
  cardsRow: { flexDirection: 'row', gap: spacing.md },
  sectionTitle: { marginTop: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowText: { flex: 1, gap: spacing.xs },
  gap: { marginTop: spacing.sm },
  gapSmall: { marginTop: spacing.xs },
});

