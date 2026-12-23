import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';
import { fontWeight, radius, useColors, useInsets, useReduceMotion } from '@/components/ui/theme';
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
import { AccountDetailSkeleton } from '@/components/accounts/AccountDetailSkeleton';
import { AccountDeleteButton } from '@/components/accounts/AccountDeleteButton';
import { useDashboard } from '@/context/DashboardContext';
import { getEffectiveTypeForAccount } from '@/core/services/transfer';

// Mismo estándar de salida del skeleton que el Home (`(tabs)/index`):
// crossfade de 240 ms con easing out cúbico; con reduce motion es instantáneo.
const SKELETON_CROSSFADE_MS = 240;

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

  // Crossfade skeleton↔contenido como en el Home: ambos montados a la vez y
  // las opacidades se cruzan al terminar la carga, para que el detalle no
  // aparezca de golpe. El skeleton solo cubre la carga inicial.
  const reduceMotion = useReduceMotion();
  const showSkeleton = isLoading;
  const skeletonOpacity = useSharedValue(showSkeleton ? 1 : 0);
  const contentOpacity = useSharedValue(showSkeleton ? 0 : 1);

  useEffect(() => {
    const duration = reduceMotion ? 0 : SKELETON_CROSSFADE_MS;
    const easing = Easing.out(Easing.cubic);

    if (showSkeleton) {
      skeletonOpacity.set(0);
      skeletonOpacity.set(withTiming(1, { duration, easing }));
      contentOpacity.set(withTiming(0, { duration, easing }));
      return;
    }

    contentOpacity.set(withTiming(1, { duration, easing }));
    skeletonOpacity.set(withTiming(0, { duration, easing }));
  }, [contentOpacity, reduceMotion, showSkeleton, skeletonOpacity]);

  const skeletonStyle = useAnimatedStyle(() => ({ opacity: skeletonOpacity.get() }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.get() }));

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

  // Totales por cuenta: una transferencia entrante suma a ingresado y una
  // saliente a gastado, igual que los conteos de las tabs del historial.
  let totalIn = 0;
  let totalOut = 0;
  for (const t of transactions) {
    if (getEffectiveTypeForAccount(t, id ?? '') === 'INCOME') {
      totalIn += t.totalAmount;
    } else {
      totalOut += t.totalAmount;
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {account ? (
        <Animated.View
          style={[styles.fillContent, contentStyle]}
          pointerEvents={showSkeleton ? 'none' : 'auto'}
        >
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
              accountId={account.id}
              isBalanceVisible={isBalanceVisible}
            />
          </ScrollView>
        </Animated.View>
      ) : isLoading ? null : (
        <Animated.View
          style={[styles.centered, styles.fillContent, { paddingHorizontal: 24 }, contentStyle]}
          pointerEvents={showSkeleton ? 'none' : 'auto'}
        >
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
        </Animated.View>
      )}

      <Animated.View
        style={[styles.fill, styles.skeletonOverlay, skeletonStyle]}
        pointerEvents={showSkeleton ? 'auto' : 'none'}
      >
        <AccountDetailSkeleton />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  fillContent: {
    flex: 1,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  skeletonOverlay: {
    zIndex: 5,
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
