import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BottomFade } from '@/components/ui/BottomFade';
import { Card } from '@/components/ui/Card';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  heroGradientDark,
  heroGradientLight,
  radius,
  spacing,
  useColors,
  useInsets,
  useThemeMode,
} from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';

export function DashboardSkeleton() {
  const colors = useColors();
  const insets = useInsets();
  const { isDark } = useThemeMode();
  const heroGradient = isDark ? heroGradientDark : heroGradientLight;
  const heroBar = {
    color: colors.onHero,
    minOpacity: 0.35,
    maxOpacity: 0.55,
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.statusBar,
          { height: insets.top, backgroundColor: heroGradient.colors[0] },
        ]}
      />

      <LinearGradient
        colors={heroGradient.colors}
        locations={heroGradient.locations}
        start={heroGradient.start}
        end={heroGradient.end}
        dither
        style={[styles.hero, { paddingTop: insets.top + 12 }]}
      >
        <ResponsiveContent style={styles.heroContent}>
          <View style={styles.heroLabelRow}>
            <Skeleton width={158} height={12} {...heroBar} />
            <Skeleton width={20} height={20} cornerRadius={radius.full} {...heroBar} />
          </View>
          <Skeleton width={252} height={54} style={styles.heroAmount} {...heroBar} />
        </ResponsiveContent>
      </LinearGradient>

      <View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.sheet,
            paddingBottom:
              insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP,
          },
        ]}
      >
        <ResponsiveContent style={styles.summaryWrap}>
          <Card variant="raised" style={styles.summary}>
            {[0, 1, 2].map((metric) => (
              <View key={metric} style={styles.metric}>
                <Skeleton width={48} height={10} />
                <Skeleton width={70} height={16} style={styles.metricValue} />
              </View>
            ))}
          </Card>
        </ResponsiveContent>

        <ResponsiveContent style={styles.content}>
          <View style={styles.sectionHeader}>
            <Skeleton width={118} height={18} />
            <Skeleton width={24} height={20} cornerRadius={radius.full} />
          </View>

          <View style={styles.carousel}>
            <Card variant="raised" shadowSize="sm" style={styles.accountCard}>
              <Skeleton width={132} height={16} />
              <Skeleton width={180} height={22} style={styles.accountBalance} />
            </Card>
            <Card shadowSize="sm" style={[styles.accountCard, styles.secondCard]}>
              <Skeleton width={76} height={11} />
              <Skeleton width={148} height={18} style={styles.accountBalance} />
            </Card>
          </View>

          <View style={styles.sectionHeader}>
            <Skeleton width={164} height={19} />
            <View style={[styles.seeMore, { backgroundColor: colors.surface }]}>
              <Skeleton width={84} height={14} />
            </View>
          </View>

          <Card>
            {[0, 1, 2, 3].map((row) => (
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
        </ResponsiveContent>
      </View>

      <BottomFade color={colors.sheet} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  hero: { paddingHorizontal: 24, paddingBottom: 100 },
  heroContent: { alignItems: 'center' },
  heroLabelRow: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroAmount: { marginTop: 12 },
  sheet: {
    marginTop: -72,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  summaryWrap: { position: 'relative', zIndex: 2, marginTop: -16 },
  summary: {
    minHeight: 80,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metric: { flex: 1, alignItems: 'center', gap: 6 },
  metricValue: { marginTop: 2 },
  content: { gap: spacing.md, paddingTop: spacing.sm },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
  },
  seeMore: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
  },
  carousel: { flexDirection: 'row', gap: 14 },
  accountCard: { width: 220, minHeight: 132, padding: spacing.lg },
  secondCard: { width: 140 },
  accountBalance: { marginTop: spacing.lg },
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
