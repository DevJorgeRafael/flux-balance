import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { createStyles } from '../theme/createStyles';
import { useColors } from '../theme/UIProvider';

export interface SectionHeadingProps {
  title: string;
  count?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = createStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.tokens.spacing.sm,
  },
  title: {
    fontSize: theme.tokens.fontSize.xl,
    fontWeight: theme.tokens.fontWeight.extraBold,
    letterSpacing: -0.3,
  },
  badge: {
    paddingHorizontal: theme.tokens.spacing.sm,
    paddingVertical: theme.tokens.spacing.xxs,
    borderRadius: theme.tokens.radius.lg,
    borderWidth: 1,
    backgroundColor: theme.colors.cardRaised,
    borderColor: theme.colors.border,
  },
  badgeText: {
    fontSize: theme.tokens.fontSize.sm,
    fontWeight: theme.tokens.fontWeight.bold,
    color: theme.colors.textLight,
  },
}));

export function SectionHeading({ title, count, color, style }: SectionHeadingProps) {
  const styles = useStyles();
  const colors = useColors();

  return (
    <View style={[styles.row, style]}>
      <Text style={[styles.title, { color: color ?? colors.text }]}>{title}</Text>
      {count !== undefined ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}
