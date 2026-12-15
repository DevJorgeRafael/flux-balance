import React from 'react';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import { EmptyState } from '@/components/ui/organisms/EmptyState';
import { useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { StatsTransactionType } from '@/core/services/stats-breakdown';

interface StatsEmptyStateProps {
  type: StatsTransactionType;
}

export function StatsEmptyState({ type }: StatsEmptyStateProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <EmptyState
      icon={<ChartPie size={28} color={colors.primaryText} strokeWidth={1.8} />}
      title={type === 'INCOME' ? t('noIncomeThisMonth') : t('noExpensesThisMonth')}
      hint={t('statsEmptyHint')}
    />
  );
}
