import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import Receipt from 'lucide-react-native/icons/receipt';
import { Transaction } from '@/core/models/transaction';
import { fontSize, radius, spacing, useColors } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { DateRangeFilterSheet } from '@/components/accounts/DateRangeFilterSheet';
import { CategoryFilterSheet } from '@/components/accounts/CategoryFilterSheet';
import type { DateRange } from '@/components/ui/organisms/DatePicker';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  filterTransactionsByCategory,
  filterTransactionsByDateRange,
  formatDateRangeLabel,
  getCategoryFilterOptions,
} from '@/core/services/transaction-date-filter';
import {
  formatTransactionGroupTitle,
  getDayEndBalanceByDate,
  groupTransactionsByDate,
} from '@/core/services/transaction-groups';
import { getEffectiveTypeForAccount } from '@/core/services/transfer';
import { AccountTransactionRow } from './AccountTransactionRow';
import { AccountFilterPills, type AccountFilterType } from './AccountFilterPills';

interface AccountTransactionsListProps {
  transactions: Transaction[];
  accountId: string;
  isBalanceVisible: boolean;
}

const PAGE_SIZE = 20;

export function AccountTransactionsList({
  transactions,
  accountId,
  isBalanceVisible,
}: AccountTransactionsListProps) {
  const [filterType, setFilterType] = useState<AccountFilterType>('ALL');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isDateSheetVisible, setIsDateSheetVisible] = useState(false);
  const [dateSheetKey, setDateSheetKey] = useState(0);
  const [isCategorySheetVisible, setIsCategorySheetVisible] = useState(false);
  const [categorySheetKey, setCategorySheetKey] = useState(0);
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
  // Memoizado junto con los conteos: sin esto, cada render (incluida la
  // doble pasada del ajuste de visibleCount al cambiar de filtro) refiltra
  // y re-renderiza la lista entera, y en Expo Go el tap se siente demorado.
  const { filteredTransactions, incomeCount, expenseCount } = useMemo(() => {
    let income = 0;
    let expense = 0;
    const filtered: Transaction[] = [];
    for (const tx of categoryFilteredTransactions) {
      // Las transferencias cuentan según la cuenta: destino = ingreso,
      // origen = gasto (así Ingresos + Gastos siempre suman Todos).
      const effectiveType = getEffectiveTypeForAccount(tx, accountId);
      if (effectiveType === 'INCOME') income += 1;
      else expense += 1;
      if (filterType === 'ALL' || effectiveType === filterType) filtered.push(tx);
    }
    return { filteredTransactions: filtered, incomeCount: income, expenseCount: expense };
  }, [categoryFilteredTransactions, filterType, accountId]);
  const hasSheetFilters = dateRange !== null || selectedCategoryId !== null;
  const dateLabel = formatDateRangeLabel(dateRange, locale);
  const selectedCategoryName = categoryOptions.find(
    (category) => category.id === selectedCategoryId
  )?.name;
  const filterKey = `${filterType}|${selectedCategoryId ?? ''}|${dateRange?.start.getTime() ?? ''}|${dateRange?.end?.getTime() ?? ''}|${transactions.length}`;
  const [previousFilterKey, setPreviousFilterKey] = useState(filterKey);

  if (filterKey !== previousFilterKey) {
    setPreviousFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  const pagedTransactions = useMemo(
    () => filteredTransactions.slice(0, visibleCount),
    [filteredTransactions, visibleCount]
  );
  const transactionGroups = useMemo(
    () => groupTransactionsByDate(pagedTransactions),
    [pagedTransactions]
  );

  // Cierre de cada día: residual del movimiento más reciente del día en el
  // historial completo (sin filtrar), para que el encabezado diga cómo
  // terminó la fecha aunque haya filtros activos. Memoizado: agrupa todo el
  // historial y no debe correr en cada render ni en la doble pasada del
  // ajuste de visibleCount.
  const dayEndBalanceByDate = useMemo(
    () => getDayEndBalanceByDate(transactions),
    [transactions]
  );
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

      <AccountFilterPills
        filterType={filterType}
        onSelectType={setFilterType}
        allCount={categoryFilteredTransactions.length}
        incomeCount={incomeCount}
        expenseCount={expenseCount}
        dateLabel={dateLabel}
        hasDateFilter={dateRange !== null}
        onOpenDateFilter={() => {
          setDateSheetKey((current) => current + 1);
          setIsDateSheetVisible(true);
        }}
        selectedCategoryName={selectedCategoryName}
        hasCategoryFilter={selectedCategoryId !== null}
        onOpenCategoryFilter={() => {
          setCategorySheetKey((current) => current + 1);
          setIsCategorySheetVisible(true);
        }}
        hasSheetFilters={hasSheetFilters}
        onClearSheetFilters={() => {
          setDateRange(null);
          setSelectedCategoryId(null);
        }}
      />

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
                        isIncome={getEffectiveTypeForAccount(tx, accountId) === 'INCOME'}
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

      <DateRangeFilterSheet
        key={`date-${dateSheetKey}`}
        visible={isDateSheetVisible}
        range={dateRange}
        onClose={() => setIsDateSheetVisible(false)}
        onApply={(range) => {
          setDateRange(range);
          setIsDateSheetVisible(false);
        }}
      />

      <CategoryFilterSheet
        key={`category-${categorySheetKey}`}
        visible={isCategorySheetVisible}
        selectedCategoryId={selectedCategoryId}
        categories={categoryOptions}
        onClose={() => setIsCategorySheetVisible(false)}
        onSelect={(categoryId) => {
          setSelectedCategoryId(categoryId);
          setIsCategorySheetVisible(false);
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
