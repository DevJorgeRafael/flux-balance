import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { fontSize, lineHeight, radius, spacing, useColors } from '@/components/ui/theme';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  hint: string;
  actions?: React.ReactNode;
}

export function EmptyState({ icon, title, hint, actions }: EmptyStateProps) {
  const colors = useColors();

  return (
    <Card style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>{icon}</View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.hint, { color: colors.textLight }]}>{hint}</Text>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '800',
    textAlign: 'center',
  },
  hint: {
    maxWidth: 320,
    marginTop: spacing.sm,
    fontSize: fontSize.md,
    lineHeight: lineHeight.lg,
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
