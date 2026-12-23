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
const TYPE_SEGMENTS = [0, 1, 2];
const SHEET_PILLS = [0, 1];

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
 * Esqueleto del detalle de cuenta: calca el diseño real —header, hero con
 * la card de flujos, encabezado del historial, filtros (segmentado de tipo
 * a ancho completo y píldoras de Fecha/Categoría en mitades) y la lista
 * agrupada por fecha con su cierre del día y el residual bajo cada importe—,
 * para que la pantalla aparezca ya formada en vez de un spinner. La card
 * condicional de proyección no se dibuja: solo existe en cuentas
 * flexibles/a plazo.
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

        <View style={styles.filters}>
          <View
            style={[styles.segmentedTrack, { backgroundColor: colors.inputBackground }]}
          >
            {TYPE_SEGMENTS.map((segment) => (
              <Skeleton
                key={segment}
                width="33%"
                height={36}
                cornerRadius={radius.lg}
                style={styles.segment}
              />
            ))}
          </View>
          <View style={styles.filterRow}>
            {SHEET_PILLS.map((pill) => (
              <Skeleton
                key={pill}
                width="50%"
                height={44}
                cornerRadius={radius.xl}
                style={styles.filterPill}
              />
            ))}
          </View>
        </View>

        <Card>
          <View style={styles.groupHeader}>
            <Skeleton width={56} height={14} />
            <Skeleton width={74} height={12} />
          </View>
          {TRANSACTION_ROWS.map((row) => (
            <React.Fragment key={row}>
              {row > 0 ? (
                <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              ) : null}
              <View style={styles.transactionRow}>
                <Skeleton width={36} height={36} cornerRadius={radius.full} />
                <View style={styles.transactionText}>
                  <Skeleton width="72%" height={14} />
                  <Skeleton width="48%" height={10} style={styles.transactionMeta} />
                </View>
                <View style={styles.amountColumn}>
                  <Skeleton width={62} height={15} />
                  <Skeleton width={48} height={11} style={styles.residual} />
                </View>
              </View>
            </React.Fragment>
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
  // Mismo ritmo que `AccountFilterPills`: track segmentado a ancho completo
  // (padding 4, segmentos de 36) y abajo Fecha/Categoría en mitades iguales.
  filters: { gap: spacing.sm, marginBottom: spacing.lg },
  segmentedTrack: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.xl,
  },
  segment: { flex: 1 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  filterPill: { flex: 1 },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: spacing.xxs,
  },
  rowDivider: { height: 1, marginLeft: 64 },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
  },
  transactionText: { flex: 1, gap: 3 },
  transactionMeta: { marginTop: spacing.xxs },
  amountColumn: { alignItems: 'flex-end' },
  residual: { marginTop: spacing.xxs },
});
