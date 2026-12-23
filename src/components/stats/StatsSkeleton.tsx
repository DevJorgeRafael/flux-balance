import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';

const VIEW_SEGMENTS = [0, 1, 2];
const TYPE_OPTIONS = [0, 1];
const CATEGORY_ROWS = [0, 1, 2, 3, 4];

// El aro de la dona real mide 188 (radio 82 + trazo 24) con el hueco de 140
// (`CategoryDonut`); el centro lleva «TOTAL» y el importe.
const DONUT_SIZE = 188;
const DONUT_HOLE = 140;

function SegmentedTrackSkeleton() {
  const colors = useColors();

  return (
    <View style={[styles.segmentedTrack, { backgroundColor: colors.inputBackground }]}>
      {VIEW_SEGMENTS.map((segment) => (
        <Skeleton
          key={segment}
          height={36}
          cornerRadius={radius.lg}
          style={styles.segment}
        />
      ))}
    </View>
  );
}

function TypeSelectorSkeleton() {
  const colors = useColors();

  return (
    <View style={[styles.typeTrack, { backgroundColor: colors.controlTrack }]}>
      {TYPE_OPTIONS.map((option) => (
        <View key={option} style={styles.typeOption}>
          <Skeleton width={56} height={12} />
          <Skeleton width={86} height={16} style={styles.typeAmount} />
        </View>
      ))}
    </View>
  );
}

function DonutSkeleton() {
  const colors = useColors();

  return (
    <View style={styles.donut} pointerEvents="none">
      <View style={styles.donutRing}>
        <Skeleton width={DONUT_SIZE} height={DONUT_SIZE} cornerRadius={radius.full} />
        <View style={styles.donutOverlay}>
          <View
            style={[
              styles.donutHole,
              { width: DONUT_HOLE, height: DONUT_HOLE, backgroundColor: colors.surface },
            ]}
          />
        </View>
        <View style={[styles.donutOverlay, styles.donutCenter]}>
          <Skeleton width={44} height={10} />
          <Skeleton width={104} height={20} style={styles.donutCenterAmount} />
        </View>
      </View>
    </View>
  );
}

function CategoryRowSkeleton({ index }: { index: number }) {
  const colors = useColors();

  return (
    <View
      style={[
        styles.categoryRow,
        index > 0 && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
      ]}
    >
      <Skeleton width={48} height={28} cornerRadius={radius.lg} />
      <View style={styles.categoryName}>
        <Skeleton width={index % 2 === 0 ? '62%' : '78%'} height={14} />
        {index === 1 ? <Skeleton width="44%" height={14} style={styles.categoryNameLine} /> : null}
      </View>
      <Skeleton width={64} height={14} />
    </View>
  );
}

/**
 * StatsSkeleton
 * Esqueleto de Estadísticas: calca la vista Categorías por defecto —selector
 * de mes, segmentado de vista, selector Ingresos/Gastos, card de la dona con
 * su total central y la lista de categorías en una sola Card—, para que la
 * pantalla aparezca formada en vez del spinner centrado.
 */
export function StatsSkeleton() {
  const colors = useColors();
  const insets = useInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContent>
          <View style={styles.monthRow}>
            <Skeleton width={40} height={40} cornerRadius={radius.full} />
            <Skeleton width={104} height={18} />
            <Skeleton width={40} height={40} cornerRadius={radius.full} />
          </View>

          <View style={styles.viewSelector}>
            <SegmentedTrackSkeleton />
          </View>

          <TypeSelectorSkeleton />

          <Card style={styles.chartCard}>
            <View style={styles.donutWrap}>
              <DonutSkeleton />
            </View>
          </Card>

          <Card>
            {CATEGORY_ROWS.map((row) => (
              <CategoryRowSkeleton key={row} index={row} />
            ))}
          </Card>
        </ResponsiveContent>
      </ScrollView>

      <BottomFade />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  viewSelector: { marginBottom: spacing.md },
  // Mismo ritmo que `SegmentedControl`: track con padding 4 y segmentos de 36.
  segmentedTrack: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.xl,
  },
  segment: { flex: 1 },
  // Réplica del track de `StatsTypeSelector` (padding xs, radio xl).
  typeTrack: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.xl,
    marginBottom: spacing.xl,
  },
  typeOption: {
    flex: 1,
    height: spacing.xxxl + spacing.xxl + spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.md,
  },
  typeAmount: { marginTop: spacing.xxs },
  chartCard: {
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginBottom: spacing.xl,
  },
  donutWrap: { alignItems: 'center' },
  // Caja de 228 como el SVG real; el aro de 188 va centrado dentro.
  donut: {
    width: 228,
    height: 228,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutRing: {
    width: DONUT_SIZE,
    height: DONUT_SIZE,
  },
  donutOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutHole: {
    borderRadius: radius.full,
  },
  donutCenter: {
    gap: spacing.xxs,
  },
  donutCenterAmount: { marginTop: spacing.xxs },
  // Mismas medidas que las filas de `CategoryBreakdownList`.
  categoryRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryName: { flex: 1, gap: spacing.xxs },
  categoryNameLine: { marginTop: spacing.xxs },
});
