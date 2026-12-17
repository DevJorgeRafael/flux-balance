import React from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { useColors } from '@/components/ui/theme';

interface FieldErrorProps {
  message?: string | null;
  style?: StyleProp<TextStyle>;
}

export function FieldError({ message, style }: FieldErrorProps) {
  const colors = useColors();
  if (!message) return null;

  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.text, { color: colors.errorText }, style]}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
});
