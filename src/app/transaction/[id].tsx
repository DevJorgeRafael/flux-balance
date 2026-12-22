import React, { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import { appAlert } from '@/components/ui/alert/appAlert';
import { showUndoToast } from '@/components/ui/alert/appUndoToast';
import { playDestructiveSound, playSuccessSound } from '@/components/ui/feedback/sounds';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { fontWeight, radius, useColors, useInsets } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { canEditTransaction } from '@/core/services/transaction-edit';
import { transactionToCreateDTO } from '@/core/services/transaction-snapshot';
import { useDashboard } from '@/context/DashboardContext';
import { SqliteTransactionRepository } from '@/infrastructure/repositories';
import { Transaction } from '@/core/models/transaction';
import { TransactionDetailCard } from '@/components/transactions/TransactionDetailCard';

const transactionRepo = new SqliteTransactionRepository();

export default function TransactionDetailScreen() {
  const rawParams = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { refreshData, isBalanceVisible } = useDashboard();

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(id));
  const [isDeleting, setIsDeleting] = useState(false);
  const hasLoadedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!id) {
        setIsLoading(false);
        return;
      }

      let isCancelled = false;
      if (!hasLoadedRef.current) {
        setIsLoading(true);
      }

      transactionRepo
        .getById(id)
        .then((tx) => {
          if (!isCancelled) {
            setTransaction(tx);
          }
        })
        .catch((e) => {
          console.error('Error cargando transacción:', e);
        })
        .finally(() => {
          if (!isCancelled) {
            hasLoadedRef.current = true;
            setIsLoading(false);
          }
        });

      return () => {
        isCancelled = true;
      };
    }, [id])
  );

  // Sin confirmación previa: se elimina al instante y la mini-notificación
  // con Deshacer restaura la copia completa (saldos incluidos) si el usuario
  // se arrepiente dentro de la ventana.
  const handleDelete = async () => {
    if (!id || !transaction || isDeleting) return;

    const snapshot = transactionToCreateDTO(transaction);
    playDestructiveSound();

    try {
      setIsDeleting(true);
      await transactionRepo.delete(id);
      refreshData();
      router.back();
      showUndoToast({
        message: t('movementDeleted'),
        actionLabel: t('undo'),
        onUndo: async () => {
          try {
            await transactionRepo.createWithSplits(snapshot);
            refreshData();
            playSuccessSound();
          } catch (err) {
            console.error('Error restaurando el movimiento:', err);
            void appAlert({
              type: 'error',
              title: t('error'),
              message: t('restoreTransactionError'),
              buttons: [{ text: t('accept') }],
            });
          }
        },
      });
    } catch (err) {
      console.error('Error eliminando transacción:', err);
      void appAlert({
        type: 'error',
        title: t('error'),
        message: t('deleteTransactionError'),
        buttons: [{ text: t('accept') }],
      });
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingHorizontal: 24 }]}>
        <Text style={[styles.errorTitle, { color: colors.text }]}>{t('movementNotFound')}</Text>
        <Pressable
          style={({ pressed }) => [
            styles.backButtonPrompt,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('goBack')}
        >
          <Text style={[styles.backButtonPromptText, { color: colors.text }]}>{t('goBack')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={t('movementDetail')}
        right={
          canEditTransaction(transaction) ? (
            <Pressable
              style={({ pressed }) => [
                styles.iconAction,
                pressed && styles.pressed,
                isDeleting && styles.disabled,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/transaction/edit',
                  params: { id: transaction.id },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={t('editMovement')}
              accessibilityState={{ disabled: isDeleting }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              disabled={isDeleting}
            >
              <Pencil size={18} color={colors.text} strokeWidth={2.2} />
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <TransactionDetailCard
          transaction={transaction}
          isBalanceVisible={isBalanceVisible}
          isDeleting={isDeleting}
          onDelete={handleDelete}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAction: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: fontWeight.extraBold,
    marginBottom: 16,
  },
  backButtonPrompt: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  backButtonPromptText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.7,
  },
});
