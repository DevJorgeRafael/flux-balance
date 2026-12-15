import React from 'react';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Plus from 'lucide-react-native/icons/plus';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/ui/organisms/EmptyState';
import { useColors } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';

interface AccountsEmptyStateProps {
  onCreateAccount: () => void;
}

export function AccountsEmptyState({ onCreateAccount }: AccountsEmptyStateProps) {
  const colors = useColors();
  const { t } = useTranslation();

  return (
    <EmptyState
      icon={<CreditCard size={28} color={colors.primaryText} strokeWidth={1.8} />}
      title={t('noAccounts')}
      hint={t('noAccountsHint')}
      actions={
        <Button
          title={t('createAccount')}
          onPress={onCreateAccount}
          leftIcon={<Plus size={17} color={colors.onPrimary} strokeWidth={2.6} />}
        />
      }
    />
  );
}
