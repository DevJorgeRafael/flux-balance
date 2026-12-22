import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { radius, spacing, useColors, useInsets } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

const DETAIL_VALUE_WIDTHS = [150, 190, 230, 170];

function DetailRowSkeleton({ valueWidth }: { valueWidth: number }) {
  return (
    <View style={styles.detailRow}>
      <Skeleton width={38} height={38} cornerRadius={radius.full} />
      <View style={styles.detailTextContainer}>
        <Skeleton width={76} height={11} style={styles.detailLabel} />
        <Skeleton width={valueWidth} height={15} />
      </View>
    </View>
  );
}

/**
 * Esqueleto de carga del detalle de movimiento: espeja la pantalla real
 * —encabezado, tarjeta héroe, «Detalles de la operación» con sus tres filas,
 * «Información adicional» y eliminar— con las mismas dimensiones, para que
 * la pantalla aparezca ya formada en vez de un spinner. No se dibuja el
 * desglose de divisiones: solo existe con más de un split.
 */
export function TransactionDetailSkeleton() {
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
        <Card style={styles.heroCard}>
          <Skeleton width={150} height={28} cornerRadius={radius.lg} style={styles.typeBadge} />
          <Skeleton width={210} height={52} style={styles.heroAmount} />
          <Skeleton width={130} height={16} style={styles.heroDescription} />
        </Card>

        <Skeleton width={180} height={16} style={styles.sectionHeading} />

        <Card style={styles.detailsGroupCard}>
          {DETAIL_VALUE_WIDTHS.map((valueWidth, index) => (
            <React.Fragment key={valueWidth}>
              {index > 0 ? (
                <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              ) : null}
              <DetailRowSkeleton valueWidth={valueWidth} />
            </React.Fragment>
          ))}
        </Card>

        <View style={styles.additionalToggle}>
          <Skeleton width={170} height={16} />
          <View style={styles.additionalToggleAction}>
            <Skeleton width={52} height={12} />
            <Skeleton width={16} height={16} cornerRadius={radius.xs} />
          </View>
        </View>

        <View style={styles.deleteAction}>
          <Skeleton width={190} height={40} cornerRadius={radius.lg} />
        </View>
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
  heroCard: {
    padding: 22,
    alignItems: 'center',
    marginBottom: 24,
  },
  typeBadge: {
    marginBottom: 12,
  },
  heroAmount: {
    marginVertical: 4,
  },
  heroDescription: {
    marginTop: 4,
    marginBottom: 14,
  },
  sectionHeading: {
    marginBottom: 10,
  },
  detailsGroupCard: {
    paddingVertical: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    marginBottom: 2,
  },
  rowDivider: {
    height: 1,
    marginLeft: 68,
  },
  additionalToggle: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: 24,
    marginBottom: spacing.sm,
  },
  additionalToggleAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deleteAction: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
});
