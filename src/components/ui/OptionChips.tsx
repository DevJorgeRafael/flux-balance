import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FieldError } from '@/components/ui/FieldError';
import { PressableScale } from '@/components/ui/atoms/PressableScale';
import { fontSize, fontWeight, radius, spacing, useColors } from '@/components/ui/theme';

export interface OptionChip {
  id: string;
  label: string;
}

interface OptionChipsProps {
  options: OptionChip[];
  selectedId: string;
  onSelect: (id: string) => void;
  allowDeselect?: boolean;
  error?: string;
}

export function OptionChips({
  options,
  selectedId,
  onSelect,
  allowDeselect = false,
  error,
}: OptionChipsProps) {
  const colors = useColors();

  return (
    <View>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = option.id === selectedId;

          return (
            <PressableScale
              key={option.id}
              scaleTo={0.97}
              onPress={() => onSelect(selected && allowDeselect ? '' : option.id)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              hitSlop={2}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.primary : colors.inputBackground,
                  borderColor: error ? colors.errorText : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selected ? colors.onPrimary : colors.text },
                ]}
              >
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
});
