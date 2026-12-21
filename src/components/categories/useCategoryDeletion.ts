import { useCallback, useState } from 'react';
import { appAlert, appConfirm } from '@/components/ui/alert/appAlert';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { Category, CategoryDeletionMode, CategoryType } from '@/core/models/category';
import { SqliteCategoryRepository } from '@/infrastructure/repositories';

const categoryRepo = new SqliteCategoryRepository();

interface UseCategoryDeletionOptions {
  category: Category | null;
  type: CategoryType | null;
  onDeleted: () => void;
}

/**
 * Flujo de eliminación de categoría: sin movimientos basta una confirmación
 * simple; con movimientos se abre la hoja que deja elegir destino o borrado
 * (mismo criterio que al eliminar una cuenta: primero se avisa cuántos hay).
 */
export function useCategoryDeletion({ category, type, onDeleted }: UseCategoryDeletionOptions) {
  const { t } = useTranslation();
  const [showSheet, setShowSheet] = useState(false);
  const [usageCount, setUsageCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const showError = useCallback(() => {
    void appAlert({
      type: 'error',
      title: t('error'),
      message: t('errorDeletingCategory'),
      buttons: [{ text: t('accept') }],
    });
  }, [t]);

  const confirmDelete = useCallback(
    async (mode: CategoryDeletionMode): Promise<boolean> => {
      if (!category || !type) return false;

      setIsDeleting(true);
      try {
        await categoryRepo.delete(category.id, type, mode);
        setShowSheet(false);
        onDeleted();
        return true;
      } catch (error) {
        console.error('Error eliminando categoría:', error);
        showError();
        return false;
      } finally {
        setIsDeleting(false);
      }
    },
    [category, onDeleted, showError, type]
  );

  const requestDelete = useCallback(async () => {
    if (!category || !type) return;

    try {
      const count = await categoryRepo.getUsageCount(category.id, type);

      if (count > 0) {
        setUsageCount(count);
        setShowSheet(true);
        return;
      }

      const confirmed = await appConfirm({
        title: t('deleteCategoryTitle'),
        message: t('deleteCategoryMessageEmpty'),
        confirmText: t('delete'),
        cancelText: t('cancel'),
        destructive: true,
      });

      if (confirmed) {
        await confirmDelete({ kind: 'uncategorize' });
      }
    } catch (error) {
      console.error('Error contando los movimientos de la categoría:', error);
      showError();
    }
  }, [category, confirmDelete, showError, t, type]);

  const closeSheet = useCallback(() => {
    if (!isDeleting) {
      setShowSheet(false);
    }
  }, [isDeleting]);

  return { showSheet, usageCount, isDeleting, requestDelete, confirmDelete, closeSheet };
}
