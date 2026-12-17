import React, { useState } from 'react';
import { Pressable, StyleSheet, View, Text } from 'react-native';
import Tag from 'lucide-react-native/icons/tag';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Calendar from 'lucide-react-native/icons/calendar';
import Clock from 'lucide-react-native/icons/clock';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import FileText from 'lucide-react-native/icons/file-text';
import Receipt from 'lucide-react-native/icons/receipt';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import Trash from 'lucide-react-native/icons/trash';
import { Transaction } from '@/core/models/transaction';
import { Button } from '@/components/ui/atoms/Button';
import { radius, spacing, useColors } from '@/components/ui/theme';
import { Card } from '@/components/ui/Card';
import { useCurrency } from '@/core/currency/useCurrency';
import { useTranslation } from '@/core/i18n/useTranslation';

interface TransactionDetailCardProps {
  transaction: Transaction;
  isBalanceVisible: boolean;
  isDeleting: boolean;
  onDelete: () => void;
}

export function TransactionDetailCard({
  transaction,
  isBalanceVisible,
  isDeleting,
  onDelete,
}: TransactionDetailCardProps) {
  const colors = useColors();
  const { format, locale } = useCurrency();
  const { t } = useTranslation();
  const [isAdditionalOpen, setIsAdditionalOpen] = useState(false);
  const hidden = !isBalanceVisible;

  const isIncome = transaction.type === 'INCOME';
  const primarySplit = transaction.splits?.[0];
  const categoryName = primarySplit?.categoryName || t('uncategorized');
  const categoryColor = primarySplit?.categoryColor || (isIncome ? colors.success : colors.expense);
  const accountName = primarySplit?.accountName || t('account');
  const notes = primarySplit?.notes;

  const formatFullDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const formatted = d.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch {
      return dateStr;
    }
  };

  const formatTime = (dateStr: string, createdAtStr?: string) => {
    try {
      let d = new Date(dateStr);
      if (isNaN(d.getTime()) || (d.getHours() === 0 && d.getMinutes() === 0 && createdAtStr)) {
        d = new Date(createdAtStr!);
      }
      if (isNaN(d.getTime())) return '--:--';
      return d.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '--:--';
    }
  };

  return (
    <>
      {/* HERO CARD TICKET */}
      <Card style={styles.heroCard}>
        <View
          style={[
            styles.typeBadge,
            { backgroundColor: isIncome ? colors.successSoft : colors.expenseSoft },
          ]}
        >
          {isIncome ? (
            <Plus size={14} color={colors.successText} strokeWidth={3} />
          ) : (
            <Minus size={14} color={colors.expenseText} strokeWidth={3} />
          )}
          <Text
            style={[
              styles.typeBadgeText,
              { color: isIncome ? colors.successText : colors.expenseText },
            ]}
          >
            {t(isIncome ? 'incomeRegistered' : 'expenseRegistered')}
          </Text>
        </View>

        <Text
          style={[
            styles.heroAmountText,
            { color: isIncome ? colors.successText : colors.text },
          ]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {format(isIncome ? transaction.totalAmount : -transaction.totalAmount, {
            showSign: isIncome,
            hidden,
          })}
        </Text>

        <Text style={[styles.heroDescription, { color: colors.text }]}>
          {transaction.description || t(isIncome ? 'generalIncome' : 'generalExpense')}
        </Text>
      </Card>

      {/* DETALLES DE LA OPERACIÓN */}
      <Text style={[styles.sectionHeading, { color: colors.text }]}>{t('operationDetails')}</Text>

      <Card style={styles.detailsGroupCard}>
        <View style={styles.detailRow}>
          <View style={[styles.detailIconBox, { backgroundColor: `${categoryColor}22` }]}>
            <Tag size={18} color={categoryColor} strokeWidth={2.5} />
          </View>
          <View style={styles.detailTextContainer}>
            <Text style={[styles.detailLabel, { color: colors.textLight }]}>{t('category')}</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{categoryName}</Text>
          </View>
        </View>

        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

        <View style={styles.detailRow}>
          <View style={[styles.detailIconBox, { backgroundColor: colors.primarySoft }]}>
            <CreditCard size={18} color={colors.primaryText} strokeWidth={2.5} />
          </View>
          <View style={styles.detailTextContainer}>
            <Text style={[styles.detailLabel, { color: colors.textLight }]}>
              {t('associatedAccount')}
            </Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{accountName}</Text>
          </View>
        </View>

        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

        <View style={styles.detailRow}>
          <View style={[styles.detailIconBox, { backgroundColor: colors.surfaceMuted }]}>
            <Calendar size={18} color={colors.text} strokeWidth={2.2} />
          </View>
          <View style={styles.detailTextContainer}>
            <Text style={[styles.detailLabel, { color: colors.textLight }]}>{t('date')}</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {formatFullDate(transaction.date)}
            </Text>
          </View>
        </View>
      </Card>

      {/* INFORMACIÓN ADICIONAL */}
      <Pressable
        onPress={() => setIsAdditionalOpen((open) => !open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isAdditionalOpen }}
        accessibilityLabel={`${t('additionalInformation')}: ${t(
          isAdditionalOpen ? 'seeLess' : 'seeMore'
        )}`}
        hitSlop={{ top: 8, bottom: 8 }}
        style={({ pressed }) => [
          styles.additionalToggle,
          pressed && styles.actionPressed,
        ]}
      >
        <Text style={[styles.sectionHeading, styles.additionalToggleTitle, { color: colors.text }]}>
          {t('additionalInformation')}
        </Text>
        <View style={styles.additionalToggleAction}>
          <Text style={[styles.additionalToggleLabel, { color: colors.primaryText }]}>
            {t(isAdditionalOpen ? 'seeLess' : 'seeMore')}
          </Text>
          {isAdditionalOpen ? (
            <ChevronUp size={16} color={colors.primaryText} strokeWidth={2.4} />
          ) : (
            <ChevronDown size={16} color={colors.primaryText} strokeWidth={2.4} />
          )}
        </View>
      </Pressable>

      {isAdditionalOpen ? (
        <Card style={styles.detailsGroupCard}>
          <View style={styles.detailRow}>
            <View style={[styles.detailIconBox, { backgroundColor: colors.surfaceMuted }]}>
              <Clock size={18} color={colors.text} strokeWidth={2.2} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={[styles.detailLabel, { color: colors.textLight }]}>
                {t('recordedTime')}
              </Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>
                {formatTime(transaction.date, transaction.createdAt)}
              </Text>
            </View>
          </View>

          {notes ? (
            <>
              <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              <View style={styles.detailRow}>
                <View style={[styles.detailIconBox, { backgroundColor: colors.surfaceMuted }]}>
                  <FileText size={18} color={colors.textLight} strokeWidth={2.2} />
                </View>
                <View style={styles.detailTextContainer}>
                  <Text style={[styles.detailLabel, { color: colors.textLight }]}>
                    {t('notesObservations')}
                  </Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>{notes}</Text>
                </View>
              </View>
            </>
          ) : null}

          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={[styles.detailIconBox, { backgroundColor: colors.surfaceMuted }]}>
              <Receipt size={18} color={colors.textLight} strokeWidth={2.2} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={[styles.detailLabel, { color: colors.textLight }]}>
                {t('internalIdentifier')}
              </Text>
              <Text style={[styles.idValueText, { color: colors.textLight }]} numberOfLines={1}>
                {transaction.id}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      {/* DESGLOSE SPLITS */}
      {transaction.splits && transaction.splits.length > 1 && (
        <View style={{ marginTop: 24 }}>
          <Text style={[styles.sectionHeading, { color: colors.text }]}>
            {t('transactionBreakdown', { count: transaction.splits.length })}
          </Text>

          <Card style={styles.detailsGroupCard}>
            {transaction.splits.map((split, sIdx) => {
              const isLastSplit = sIdx === transaction.splits.length - 1;
              return (
                <View key={split.id || sIdx}>
                  <View style={styles.splitRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.splitCategory, { color: colors.text }]}>
                        {split.categoryName || t('general')}
                      </Text>
                      <Text style={[styles.splitAccount, { color: colors.textLight }]}>
                        {split.accountName || t('account')}
                      </Text>
                      {split.notes && (
                        <Text style={[styles.splitNotes, { color: colors.textLight }]}>
                          {split.notes}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.splitAmount, { color: isIncome ? colors.successText : colors.text }]}>
                      {format(isIncome ? split.amount : -split.amount, {
                        showSign: isIncome,
                        hidden,
                      })}
                    </Text>
                  </View>
                  {!isLastSplit && (
                    <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
                  )}
                </View>
              );
            })}
          </Card>
        </View>
      )}

      <Button
        title={isDeleting ? t('deleting') : t('deleteThisMovement')}
        onPress={onDelete}
        variant="ghost"
        size="sm"
        leftIcon={
          <View style={styles.deleteIcon}>
            <Trash size={17} color={colors.errorText} strokeWidth={2.2} />
          </View>
        }
        textStyle={{ color: colors.errorText, fontSize: 14 }}
        style={styles.deleteAction}
        disabled={isDeleting}
        loading={isDeleting}
      />
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: 22,
    alignItems: 'center',
    marginBottom: 24,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    marginBottom: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  heroAmountText: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.2,
    marginVertical: 4,
    textAlign: 'center',
  },
  heroDescription: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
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
  additionalToggleTitle: {
    marginBottom: 0,
  },
  additionalToggleAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  additionalToggleLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionPressed: {
    opacity: 0.7,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: -0.2,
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
  detailIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  idValueText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  rowDivider: {
    height: 1,
    marginLeft: 68,
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  splitCategory: {
    fontSize: 14,
    fontWeight: '800',
  },
  splitAccount: {
    fontSize: 12,
    marginTop: 2,
  },
  splitNotes: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
  splitAmount: {
    fontSize: 16,
    fontWeight: '800',
  },
  deleteAction: {
    alignSelf: 'center',
    marginTop: spacing.xl,
  },
  deleteIcon: {
    marginRight: spacing.sm,
  },
});
