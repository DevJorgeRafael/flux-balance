import React, { type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Plus from 'lucide-react-native/icons/plus';
import { SelectField } from '@/components/ui/SelectField';
import { useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { startAccountCreationFromTransaction } from '@/components/dashboard/accountCreationHandoff';

type AccountSelectFieldProps = Omit<
  ComponentProps<typeof SelectField>,
  'footer'
> & {
  target: 'source' | 'destination';
};

export function AccountSelectField({
  target,
  ...props
}: AccountSelectFieldProps) {
  const colors = useColors();
  const { t } = useTranslation();

  const handleCreate = (close: () => void) => {
    close();
    startAccountCreationFromTransaction(target);
  };

  return (
    <SelectField
      {...props}
      footer={(close) => (
        <Pressable
          onPress={() => handleCreate(close)}
          accessibilityRole="button"
          accessibilityLabel={t('newAccount')}
          style={({ pressed }) => [
            styles.footerRow,
            { borderTopColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <Plus size={18} color={colors.primaryText} strokeWidth={2.4} />
          <Text style={[styles.footerText, { color: colors.primaryText }]}>
            {t('newAccount')}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  footerRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
