import React, { useCallback, useState } from 'react';
import Trash from 'lucide-react-native/icons/trash';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { IconButton } from '@/components/ui/atoms/IconButton';
import { useColors } from '@/components/ui/theme';
import type { AccountDeletionSummary } from '@/core/models/account';
import { useTranslation } from '@/core/i18n/useTranslation';
import { accountHasLinkedData } from '@/core/services/account-deletion';
import { SqliteAccountRepository } from '@/infrastructure/repositories';
import { AccountDeleteModal } from './AccountDeleteModal';

interface AccountDeleteButtonProps {
  accountId: string;
  accountName: string;
  onDeleted: () => void;
}

const accountRepo = new SqliteAccountRepository();

export function AccountDeleteButton({
  accountId,
  accountName,
  onDeleted,
}: AccountDeleteButtonProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const [summary, setSummary] = useState<AccountDeletionSummary | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const showDeleteError = useCallback(() => {
    void appAlert({
      type: 'error',
      title: t('error'),
      message: t('deleteAccountError'),
      buttons: [{ text: t('accept') }],
    });
  }, [t]);

  const handleDelete = useCallback(async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await accountRepo.delete(accountId);
      setIsModalVisible(false);
      onDeleted();
    } catch (error) {
      console.error('Error eliminando cuenta:', error);
      showDeleteError();
    } finally {
      setIsDeleting(false);
    }
  }, [accountId, isDeleting, onDeleted, showDeleteError]);

  const handlePress = useCallback(async () => {
    if (isDeleting) return;
    try {
      const nextSummary = await accountRepo.getDeletionSummary(accountId);
      if (!nextSummary) {
        showDeleteError();
        return;
      }
      setSummary(nextSummary);

      if (!accountHasLinkedData(nextSummary)) {
        const confirmed = await appConfirm({
          title: t('deleteAccountTitle'),
          message: t('deleteAccountMessageEmpty', { name: accountName }),
          confirmText: t('deleteAccount'),
          cancelText: t('cancel'),
          destructive: true,
        });
        if (confirmed) await handleDelete();
        return;
      }

      setIsModalVisible(true);
    } catch (error) {
      console.error('Error preparando la eliminación de cuenta:', error);
      showDeleteError();
    }
  }, [accountId, accountName, handleDelete, isDeleting, showDeleteError, t]);

  return (
    <>
      <IconButton
        icon={<Trash size={22} color={colors.errorText} strokeWidth={2.2} />}
        accessibilityLabel={t('deleteAccount')}
        onPress={() => void handlePress()}
        disabled={isDeleting}
      />
      <AccountDeleteModal
        visible={isModalVisible}
        accountName={accountName}
        summary={summary}
        onClose={() => setIsModalVisible(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}
