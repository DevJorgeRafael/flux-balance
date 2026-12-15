import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import X from 'lucide-react-native/icons/x';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { fontSize, spacing, useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface SheetHeaderProps {
  title: string;
  onClose: () => void;
}

export function SheetHeader({ title, onClose }: SheetHeaderProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
        {title}
      </Text>
      <IconButton
        icon={<X size={22} color={colors.textLight} strokeWidth={2} />}
        accessibilityLabel={t('close')}
        onPress={onClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: fontSize.xl,
    fontWeight: '800',
  },
});
