import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, Text, Pressable, type LayoutChangeEvent } from 'react-native';
import ListFilter from 'lucide-react-native/icons/list-filter';
import Receipt from 'lucide-react-native/icons/receipt';
import X from 'lucide-react-native/icons/x';
import Animated from 'react-native-reanimated';
import { useElasticIndicator, type SegmentFrame } from '@/components/ui/hooks/useElasticIndicator';
import { Transaction } from '@/core/models/transaction';
import { fontSize, radius, spacing, useColors, useReduceMotion } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { TransactionFiltersSheet } from '@/components/accounts/TransactionFiltersSheet';
import type { DateRange } from '@/components/ui/organisms/DatePicker';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  filterTransactionsByCategory,
  filterTransactionsByDateRange,
  getCategoryFilterOptions,
} from '@/core/services/transaction-date-filter';
import {
  formatTransactionGroupTitle,
  getDayEndBalanceByDate,
  groupTransactionsByDate,
} from '@/core/services/transaction-groups';
import { AccountTransactionRow } from './AccountTransactionRow';

interface AccountTransactionsListProps {
  transactions: Transaction[];
  accountId: string;
  isBalanceVisible: boolean;
}

type FilterType = 'ALL' | 'INCOME' | 'EXPENSE';

const PAGE_SIZE = 20;

export function AccountTransactionsList({
  transactions,
  accountId,
  isBalanceVisible,
}: AccountTransactionsListProps) {
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isFiltersSheetVisible, setIsFiltersSheetVisible] = useState(false);
  const [filtersSheetKey, setFiltersSheetKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const colors = useColors();
  const { format, locale } = useCurrency();
  const { t } = useTranslation();

  const categoryOptions = useMemo(
    () => getCategoryFilterOptions(transactions),
    [transactions]
  );

  const dateFilteredTransactions = useMemo(
    () => filterTransactionsByDateRange(transactions, dateRange),
    [transactions, dateRange]
  );
  const categoryFilteredTransactions = useMemo(
    () => filterTransactionsByCategory(dateFilteredTransactions, selectedCategoryId),
    [dateFilteredTransactions, selectedCategoryId]
  );
  const filteredTransactions = categoryFilteredTransactions.filter((tx) => {
    if (filterType === 'ALL') return true;
    return tx.type === filterType;
  });
  const incomeCount = categoryFilteredTransactions.filter((tx) => tx.type === 'INCOME').length;
  const expenseCount = categoryFilteredTransactions.filter((tx) => tx.type === 'EXPENSE').length;
  const hasSheetFilters = dateRange !== null || selectedCategoryId !== null;
  const selectedCategoryName = categoryOptions.find(
    (category) => category.id === selectedCategoryId
  )?.name;
  const filterKey = `${filterType}|${selectedCategoryId ?? ''}|${dateRange?.start.getTime() ?? ''}|${dateRange?.end?.getTime() ?? ''}|${transactions.length}`;
  const [previousFilterKey, setPreviousFilterKey] = useState(filterKey);

  if (filterKey !== previousFilterKey) {
    setPreviousFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  const pagedTransactions = filteredTransactions.slice(0, visibleCount);
  const transactionGroups = groupTransactionsByDate(pagedTransactions);

  // Cierre de cada día: residual del movimiento más reciente del día en el
  // historial completo (sin filtrar), para que el encabezado diga cómo
  // terminó la fecha aunque haya filtros activos.
  const dayEndBalanceByDate = getDayEndBalanceByDate(transactions);
  const filters: { type: FilterType; label: string; count: number }[] = [
    { type: 'ALL', label: t('allMovements'), count: dateFilteredTransactions.length },
    { type: 'INCOME', label: t('income'), count: incomeCount },
    { type: 'EXPENSE', label: t('expense'), count: expenseCount },
  ];

  // The filter pills share the app's elastic indicator (see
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

  return (
    <>
      {/* HISTORIAL COMPLETO DE MOVIMIENTOS */}
      <View style={styles.historySectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('movementHistory')}</Text>
        <Text style={[styles.historyCountText, { color: colors.textLight }]}>
          {t(
            filteredTransactions.length === 1 ? 'movementCountOne' : 'movementCountMany',
            { count: filteredTransactions.length }
          )}
        </Text>
      </View>

      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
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
              onPress={() => setFilterType(type)}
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
              backgroundColor: hasSheetFilters ? colors.primarySoft : colors.surface,
              borderColor: hasSheetFilters ? colors.primaryText : colors.border,
            },
            pressed && styles.pressed,
          ]}
          onPress={() => {
            setFiltersSheetKey((current) => current + 1);
            setIsFiltersSheetVisible(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            selectedCategoryName ? `${t('filters')}: ${selectedCategoryName}` : t('filters')
          }
          hitSlop={2}
        >
          <ListFilter
            size={16}
            color={hasSheetFilters ? colors.primaryText : colors.textLight}
            strokeWidth={2.2}
          />
          <Text
            style={[
              styles.filterPillText,
              { color: hasSheetFilters ? colors.primaryText : colors.textLight },
            ]}
            numberOfLines={1}
          >
            {t('filters')}
          </Text>
        </Pressable>

        {hasSheetFilters ? (
          <Pressable
            style={({ pressed }) => [
              styles.dateClearButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.pressed,
            ]}
            onPress={() => {
              setDateRange(null);
              setSelectedCategoryId(null);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('clearDateFilter')}
            hitSlop={2}
          >
            <X size={15} color={colors.textLight} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </ScrollView>

      {/* Lista de Movimientos */}
      {filteredTransactions.length === 0 ? (
        <Card style={styles.emptyContainer}>
          <View style={{ marginBottom: 12 }}>
            <Receipt size={32} color={colors.textLight} strokeWidth={1.5} />
          </View>
          <Text style={[styles.emptyHeading, { color: colors.text }]}>{t('noMovements')}</Text>
          <Text style={[styles.emptySubtext, { color: colors.textLight }]}>
            {dateRange || selectedCategoryId
              ? t('noFilteredMovements')
              : filterType === 'ALL'
                ? t('noAccountMovements')
                : t('noFilteredMovements')}
          </Text>
        </Card>
      ) : (
        <Card>
          {transactionGroups.map((group, groupIndex) => {
            const dayEndBalance = dayEndBalanceByDate.get(group.dateKey);

            return (
              <View key={group.dateKey}>
                {groupIndex > 0 ? (
                  <View style={[styles.groupDivider, { backgroundColor: colors.border }]} />
                ) : null}
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupTitle, { color: colors.textLight }]} numberOfLines={1}>
                    {formatTransactionGroupTitle(group.dateKey, locale, {
                      today: t('today'),
                      yesterday: t('yesterday'),
                    })}
                  </Text>
                  {dayEndBalance !== undefined ? (
                    <Text
                      style={[styles.groupDayEnd, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {format(dayEndBalance, { hidden: !isBalanceVisible })}
                    </Text>
                  ) : null}
                </View>
                {group.transactions.map((tx, index) => {
                  const metaLabel =
                    tx.type === 'TRANSFER'
                      ? (tx.splits.find((split) => split.accountId !== accountId)?.accountName ??
                        t('account'))
                      : (tx.splits?.[0]?.categoryName ?? t('uncategorized'));

                  return (
                    <React.Fragment key={tx.id}>
                      {index > 0 ? (
                        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
                      ) : null}
                      <AccountTransactionRow
                        transaction={tx}
                        metaLabel={metaLabel}
                        isBalanceVisible={isBalanceVisible}
                      />
                    </React.Fragment>
                  );
                })}
              </View>
            );
          })}
        </Card>
      )}

      {filteredTransactions.length > visibleCount ? (
        <Pressable
          onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
          accessibilityRole="button"
          accessibilityLabel={t('moreMovements')}
          style={({ pressed }) => [
            styles.moreButton,
            { backgroundColor: colors.primarySoft },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.moreButtonText, { color: colors.primaryText }]}>
            {t('moreMovements')}
          </Text>
        </Pressable>
      ) : null}

      <TransactionFiltersSheet
        key={filtersSheetKey}
        visible={isFiltersSheetVisible}
        range={dateRange}
        categoryId={selectedCategoryId}
        categories={categoryOptions}
        onClose={() => setIsFiltersSheetVisible(false)}
        onApply={(filters) => {
          setDateRange(filters.range);
          setSelectedCategoryId(filters.categoryId);
          setIsFiltersSheetVisible(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  historySectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  historyCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateClearButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillsScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 24,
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
  // The travelling pill behind the three type filters, anchored at the first.
  filterPillIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    borderRadius: radius.xl,
  },
  filterPillWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
  },
  groupTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  groupDayEnd: {
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  groupDivider: {
    height: 2,
    marginHorizontal: 16,
  },
  rowDivider: {
    height: 1,
    marginLeft: 64,
  },
  moreButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    marginTop: spacing.md,
  },
  moreButtonText: {
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
});
