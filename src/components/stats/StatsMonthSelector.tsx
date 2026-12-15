import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { useColors } from '@/components/ui/theme';

interface StatsMonthSelectorProps {
  monthLabel: string;
  previousLabel: string;
  nextLabel: string;
  nextDisabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function StatsMonthSelector({
  monthLabel,
  previousLabel,
  nextLabel,
  nextDisabled,
  onPrevious,
  onNext,
}: StatsMonthSelectorProps) {
  const colors = useColors();

  return (
    <View style={styles.container}>
      <IconButton
        icon={<ChevronLeft size={20} color={colors.text} strokeWidth={2.4} />}
        accessibilityLabel={previousLabel}
        onPress={onPrevious}
      />

      <Text
        accessibilityRole="header"
        style={[styles.label, { color: colors.text }]}
        numberOfLines={1}
      >
        {monthLabel}
      </Text>

      <IconButton
        icon={
          <ChevronRight
            size={20}
            color={nextDisabled ? colors.textLight : colors.text}
            strokeWidth={2.4}
          />
        }
        accessibilityLabel={nextLabel}
        onPress={onNext}
        disabled={nextDisabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});
