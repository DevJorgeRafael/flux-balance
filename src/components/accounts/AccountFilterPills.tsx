import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import CalendarRange from 'lucide-react-native/icons/calendar-range';
import ListFilter from 'lucide-react-native/icons/list-filter';
import X from 'lucide-react-native/icons/x';
import { useElasticIndicator, type SegmentFrame } from '@/components/ui/hooks/useElasticIndicator';
import { radius, spacing, useColors, useReduceMotion } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

export type AccountFilterType = 'ALL' | 'INCOME' | 'EXPENSE';

// Al tocar la ✕ la fila completa regresa a su sitio: el scroll de vuelta dura
// 600 ms para leerse como un movimiento y no como un salto, y la ✕ se apaga
// en 280 ms acompasando ese regreso.
const RETURN_SCROLL_MS = 600;
const CLEAR_BUTTON_EXIT_MS = 280;

// Ida y vuelta suave para el regreso: acelera al salir y frena al llegar.
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface AccountFilterPillsProps {
  filterType: AccountFilterType;
  onSelectType: (type: AccountFilterType) => void;
  allCount: number;
  incomeCount: number;
  expenseCount: number;
  dateLabel: string | null;
  hasDateFilter: boolean;
  onOpenDateFilter: () => void;
  selectedCategoryName?: string;
  hasCategoryFilter: boolean;
  onOpenCategoryFilter: () => void;
  hasSheetFilters: boolean;
  onClearSheetFilters: () => void;
}

export function AccountFilterPills({
  filterType,
  onSelectType,
  allCount,
  incomeCount,
  expenseCount,
  dateLabel,
  hasDateFilter,
  onOpenDateFilter,
  selectedCategoryName,
  hasCategoryFilter,
  onOpenCategoryFilter,
  hasSheetFilters,
  onClearSheetFilters,
}: AccountFilterPillsProps) {
  const colors = useColors();
  const { t } = useTranslation();

  const filters: { type: AccountFilterType; label: string; count: number }[] = [
    { type: 'ALL', label: t('allMovements'), count: allCount },
    { type: 'INCOME', label: t('income'), count: incomeCount },
    { type: 'EXPENSE', label: t('expense'), count: expenseCount },
  ];

  // The type pills share the app's elastic indicator (see
  // `useElasticIndicator`): one pill springs between the measured boxes and
  // its colour washes per type, instead of the fill swapping instantly.
  const reduceMotion = useReduceMotion();
  const [pillFrames, setPillFrames] = useState<(SegmentFrame | null)[]>([]);
  const filterIndex = filters.findIndex((filter) => filter.type === filterType);
  const normalizedPillFrames = useMemo<SegmentFrame[] | null>(() => {
    if (pillFrames.length < filters.length) return null;
    const boxes = pillFrames.slice(0, filters.length);
    if (boxes.some((box) => !box)) return null;
    const base = boxes[0]!.x;
    return boxes.map((box) => ({ x: box!.x - base, width: box!.width }));
  }, [pillFrames, filters.length]);
  const pillColors = useMemo(
    () => [colors.primarySoft, colors.successSoft, colors.expenseSoft],
    [colors.primarySoft, colors.successSoft, colors.expenseSoft]
  );
  const pillIndicator = useElasticIndicator(filterIndex, normalizedPillFrames, pillColors, reduceMotion, {
    // Short hops between neighbouring pills read too quick at the standard
    // spring: travel slower, bounce more, squash harder.
    duration: 650,
    dampingRatio: 0.55,
    stretch: 0.12,
    squash: 0.1,
  });

  const handlePillLayout = (pillIndex: number) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setPillFrames((current) => {
      if (current[pillIndex]?.x === x && current[pillIndex]?.width === width) return current;
      const next = [...current];
      next[pillIndex] = { x, width };
      return next;
    });
  };

  // ScrollView de RN pelado, igual que el carrusel del home: así la fila
  // conserva sus físicas nativas (rebote al chocar con el borde y exclusión
  // del gesto de volver del sistema sobre su área). Con Animated.ScrollView
  // el arrastre desde la primera píldora, pegada al borde izquierdo, lo
  // robaba el gesto de volver y no arrastraba hacia la izquierda; la vuelta
  // lenta se logra con scrollTo por frame sin animar el contenedor.
  const pillsScrollRef = useRef<ScrollViewInstance>(null);
  const pillsOffsetRef = useRef(0);
  const returnFrameRef = useRef<number | null>(null);
  const previousHasSheetFilters = useRef(hasSheetFilters);

  const handlePillsScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    pillsOffsetRef.current = event.nativeEvent.contentOffset.x;
  };

  // El dedo toma la fila: la vuelta en curso se cancela y no pelea el gesto.
  const cancelReturn = useCallback(() => {
    if (returnFrameRef.current !== null) {
      cancelAnimationFrame(returnFrameRef.current);
      returnFrameRef.current = null;
    }
  }, []);

  // Al quitar los filtros de hoja, la fila vuelve a su posición original
  // recorriendo el scroll en RETURN_SCROLL_MS con una curva de ida y vuelta.
  useEffect(() => {
    const wasActive = previousHasSheetFilters.current;
    previousHasSheetFilters.current = hasSheetFilters;
    if (hasSheetFilters) {
      cancelReturn();
      return;
    }
    if (!wasActive) return;
    if (reduceMotion) {
      pillsScrollRef.current?.scrollTo({ x: 0, animated: false });
      return;
    }
    const startX = pillsOffsetRef.current;
    if (startX <= 0) return;
    const startTime = Date.now();
    const step = () => {
      const progress = Math.min((Date.now() - startTime) / RETURN_SCROLL_MS, 1);
      const x = startX * (1 - easeInOutCubic(progress));
      pillsScrollRef.current?.scrollTo({ x, animated: false });
      if (progress < 1) {
        returnFrameRef.current = requestAnimationFrame(step);
      } else {
        returnFrameRef.current = null;
      }
    };
    returnFrameRef.current = requestAnimationFrame(step);
    return () => cancelReturn();
  }, [cancelReturn, hasSheetFilters, reduceMotion]);

  return (
    <ScrollView
      ref={pillsScrollRef}
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      onScroll={handlePillsScroll}
      scrollEventThrottle={16}
      onScrollBeginDrag={cancelReturn}
      style={styles.filterPillsScroll}
      contentContainerStyle={styles.filterPillsRow}
    >
      {pillIndicator.visible && (
        <Animated.View pointerEvents="none" style={[styles.filterPillIndicator, pillIndicator.style]} />
      )}
      {filters.map(({ type, label, count }, pillIndex) => {
        const selected = filterType === type;
        const accent =
          type === 'ALL'
            ? colors.primaryText
            : type === 'INCOME'
              ? colors.successText
              : colors.expenseText;
        const softAccent =
          type === 'ALL'
            ? colors.primarySoft
            : type === 'INCOME'
              ? colors.successSoft
              : colors.expenseSoft;
        const text = `${label} (${count})`;

        return (
          <Pressable
            key={type}
            onLayout={handlePillLayout(pillIndex)}
            style={({ pressed }) => [
              styles.filterPillBtn,
              {
                // Until the indicator is measured, the selected pill paints itself.
                backgroundColor:
                  selected && pillIndicator.visible
                    ? 'transparent'
                    : selected
                      ? softAccent
                      : colors.surface,
                borderColor: selected ? accent : colors.border,
              },
              pressed && styles.pressed,
            ]}
            onPress={() => onSelectType(type)}
            accessibilityRole="button"
            accessibilityLabel={text}
            accessibilityState={{ selected }}
            hitSlop={2}
          >
            <Text
              style={[
                styles.filterPillText,
                { color: selected ? accent : colors.textLight },
              ]}
            >
              {text}
            </Text>
          </Pressable>
        );
      })}

      <Pressable
        style={({ pressed }) => [
          styles.filterPillBtn,
          styles.filterPillWithIcon,
          {
            backgroundColor: hasDateFilter ? colors.primarySoft : colors.surface,
            borderColor: hasDateFilter ? colors.primaryText : colors.border,
          },
          pressed && styles.pressed,
        ]}
        onPress={onOpenDateFilter}
        accessibilityRole="button"
        accessibilityLabel={t('filterByDate')}
        hitSlop={2}
      >
        <CalendarRange
          size={16}
          color={hasDateFilter ? colors.primaryText : colors.textLight}
          strokeWidth={2.2}
        />
        <Text
          style={[
            styles.filterPillText,
            { color: hasDateFilter ? colors.primaryText : colors.textLight },
          ]}
          numberOfLines={1}
        >
          {dateLabel ?? t('date')}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.filterPillBtn,
          styles.filterPillWithIcon,
          {
            backgroundColor: hasCategoryFilter ? colors.primarySoft : colors.surface,
            borderColor: hasCategoryFilter ? colors.primaryText : colors.border,
          },
          pressed && styles.pressed,
        ]}
        onPress={onOpenCategoryFilter}
        accessibilityRole="button"
        accessibilityLabel={
          selectedCategoryName ? `${t('category')}: ${selectedCategoryName}` : t('category')
        }
        hitSlop={2}
      >
        <ListFilter
          size={16}
          color={hasCategoryFilter ? colors.primaryText : colors.textLight}
          strokeWidth={2.2}
        />
        <Text
          style={[
            styles.filterPillText,
            { color: hasCategoryFilter ? colors.primaryText : colors.textLight },
          ]}
          numberOfLines={1}
        >
          {selectedCategoryName ?? t('category')}
        </Text>
      </Pressable>

      {hasSheetFilters ? (
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(160)}
          exiting={reduceMotion ? undefined : FadeOut.duration(CLEAR_BUTTON_EXIT_MS)}
        >
          <Pressable
            style={({ pressed }) => [
              styles.dateClearButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.pressed,
            ]}
            onPress={onClearSheetFilters}
            accessibilityRole="button"
            accessibilityLabel={t('clearDateFilter')}
            hitSlop={2}
          >
            <X size={15} color={colors.textLight} strokeWidth={2.2} />
          </Pressable>
        </Animated.View>
        ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Carrusel a sangre, igual que el de cuentas del home: cancela el margen de
  // la pantalla para que las píldoras se recorten contra el borde y, en
  // reposo, la primera alinee con el título de la sección y la Card de abajo.
  filterPillsScroll: {
    flexGrow: 0,
    marginHorizontal: -24,
    marginBottom: 16,
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    // Mismo track que el home: padding (no margin) en ambos bordes, así en
    // reposo la primera píldora queda a 24px y al final la última también.
    paddingHorizontal: 24,
  },
  filterPillIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    // Anclado tras el padding inicial, como en SegmentedControl: los frames
    // van normalizados a la primera píldora, así que el indicador parte a 24px.
    start: 24,
    borderRadius: radius.xl,
  },
  filterPillBtn: {
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  filterPillWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPillText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  dateClearButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});
