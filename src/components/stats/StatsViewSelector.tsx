import React from 'react';
import { StyleSheet } from 'react-native';
import ChartLine from 'lucide-react-native/icons/chart-line';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import Wallet from 'lucide-react-native/icons/wallet';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '@/components/ui/molecules/SegmentedControl';
import { spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

export type StatsView = 'categories' | 'trend' | 'balance';

interface StatsViewSelectorProps {
  value: StatsView;
  onChange: (view: StatsView) => void;
}

export function StatsViewSelector({ value, onChange }: StatsViewSelectorProps) {
  const colors = useColors();
  const { t } = useTranslation();

  const options: SegmentedControlOption<StatsView>[] = [
    {
      value: 'categories',
      label: t('statsViewCategories'),
      icon: (
        <ChartPie
          size={14}
          color={value === 'categories' ? colors.primaryText : colors.textLight}
          strokeWidth={2.3}
        />
      ),
    },
    {
      value: 'trend',
      label: t('statsViewTrend'),
      icon: (
        <ChartLine
          size={14}
          color={value === 'trend' ? colors.primaryText : colors.textLight}
          strokeWidth={2.3}
        />
      ),
    },
    {
      value: 'balance',
      label: t('statsViewBalance'),
      icon: (
        <Wallet
          size={14}
          color={value === 'balance' ? colors.primaryText : colors.textLight}
          strokeWidth={2.3}
        />
      ),
    },
  ];

  return (
    <SegmentedControl
      options={options}
      value={value}
      onChange={onChange}
      style={styles.control}
    />
  );
}

const styles = StyleSheet.create({
  control: {
    marginBottom: spacing.md,
  },
});
