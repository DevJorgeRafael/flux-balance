import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { fontWeight, radius, useColors, useInsets } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import {
  SqliteAccountRepository,
  SqliteTransactionRepository,
} from '@/infrastructure/repositories';
import { Account } from '@/core/models/account';
import { Transaction } from '@/core/models/transaction';
import { AccountDetailHero } from '@/components/accounts/AccountDetailHero';
import { AccountProjectionCard } from '@/components/accounts/AccountProjectionCard';
import { AccountTransactionsList } from '@/components/accounts/AccountTransactionsList';
import { AccountDeleteButton } from '@/components/accounts/AccountDeleteButton';
import { useDashboard } from '@/context/DashboardContext';

const accountRepo = new SqliteAccountRepository();
const transactionRepo = new SqliteTransactionRepository();

export default function AccountDetailScreen() {
  const rawParams = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const colors = useColors();
  const insets = useInsets();
  const { t } = useTranslation();
  const { refreshData, handleSelectAccountFilter, selectedFilterAccountId, isBalanceVisible } =
    useDashboard();

  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(id));
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadAccountData = useCallback(async () => {
    if (!id) return;
    try {
      const acc = await accountRepo.getById(id);
      let txs: Transaction[] = [];
      if (acc) {
        txs = await transactionRepo.getAll({ accountId: id });
      }
      setAccount(acc);
      setTransactions(txs);
    } catch (e) {
      console.error('Error cargando detalle de cuenta:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadAccountData();
    }, [loadAccountData])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadAccountData();
  };

  const handleDeleted = useCallback(() => {
    if (selectedFilterAccountId === id) {
      handleSelectAccountFilter(null);
    }
    refreshData();
    router.back();
  }, [handleSelectAccountFilter, id, refreshData, selectedFilterAccountId]);

  const totalIn = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const totalOut = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!account) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingHorizontal: 24 }]}>
        <Text style={[styles.errorTitle, { color: colors.text }]}>{t('accountNotFound')}</Text>
        <Pressable
          style={({ pressed }) => [
            styles.backButtonPrompt,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('backToDashboard')}
        >
          <Text style={[styles.backButtonPromptText, { color: colors.text }]}>{t('backToDashboard')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader
        title={account.name}
        right={
          <AccountDeleteButton
            accountId={account.id}
            accountName={account.name}
            onDeleted={handleDeleted}
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Hero & Métricas */}
        <AccountDetailHero
          account={account}
          totalIn={totalIn}
          totalOut={totalOut}
          isBalanceVisible={isBalanceVisible}
        />

        <AccountProjectionCard account={account} isBalanceVisible={isBalanceVisible} />

        {/* Historial de Movimientos */}
        <AccountTransactionsList
          transactions={transactions}
          isBalanceVisible={isBalanceVisible}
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
  scrollContent: {
    paddingHorizontal: 24,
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
    paddingVertical: 12,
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
});
