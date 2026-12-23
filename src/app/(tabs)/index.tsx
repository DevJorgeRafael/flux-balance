import React, { useEffect } from 'react';
import { StyleSheet, View, RefreshControl } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Plus from 'lucide-react-native/icons/plus';
import {
  heroGradientDark,
  heroGradientLight,
  useColors,
  useInsets,
  useReduceMotion,
  useThemeMode,
} from '@/components/ui/theme';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { DashboardSummaryCard } from '@/components/dashboard/DashboardSummaryCard';
import { AccountCarousel } from '@/components/dashboard/AccountCarousel';
import { RecentTransactionsList } from '@/components/dashboard/RecentTransactionsList';
import { HomeReviewCard } from '@/components/dashboard/HomeReviewCard';
import { HomeReveal } from '@/components/dashboard/HomeReveal';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { BottomFade } from '@/components/ui/BottomFade';
import { ResponsiveContent } from '@/components/ui/ResponsiveContent';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/ui/organisms/EmptyState';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboard } from '@/context/DashboardContext';
import { useUiPreviewStore } from '@/store/uiPreviewStore';
import { TAB_BAR_CONTENT_GAP, TAB_BAR_CONTENT_OFFSET } from '@/components/navigation/tabBarLayout';

const SKELETON_CROSSFADE_MS = 240;

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useInsets();
  const { isDark } = useThemeMode();
  const { t } = useTranslation();
  const {
    accounts,
    totalBalance,
    monthlyTotals,
    isLoading,
    isRefreshing,
    isBalanceVisible,
    toggleBalanceVisibility,
    transactions,
    selectedFilterAccountId,
    selectedAccountName,
    handleSelectAccountFilter,
    handleRefresh,
    openAccountModal,
    openTransactionModal,
  } = useDashboard();
  const showSkeletonPreview = useUiPreviewStore(
    (state) => state.showDashboardSkeleton
  );

  const heroGradient = isDark ? heroGradientDark : heroGradientLight;
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });
  const statusBarStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 100], [1, 0], Extrapolation.CLAMP),
  }));

  const showSkeleton = isLoading || showSkeletonPreview;
  const reduceMotion = useReduceMotion();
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

  return (
    <View style={styles.screen}>
      <Animated.View
        style={[styles.screen, { backgroundColor: colors.background }, contentStyle]}
        pointerEvents={showSkeleton ? 'none' : 'auto'}
      >
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        <LinearGradient
          colors={heroGradient.colors}
          locations={heroGradient.locations}
          start={heroGradient.start}
          end={heroGradient.end}
          dither
          style={[styles.heroZone, { paddingTop: insets.top + 12 }]}
        >
          <ResponsiveContent>
            <DashboardHero
              totalBalance={totalBalance}
              isBalanceVisible={isBalanceVisible}
              onToggleBalanceVisibility={toggleBalanceVisibility}
            />
          </ResponsiveContent>
        </LinearGradient>

        <View style={styles.sheetStack}>
          <ResponsiveContent style={styles.summaryReveal}>
            <HomeReveal delay={80}>
              <DashboardSummaryCard
                monthlyTotals={monthlyTotals}
                isBalanceVisible={isBalanceVisible}
              />
            </HomeReveal>
          </ResponsiveContent>

          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.sheet,
                paddingBottom: insets.bottom + TAB_BAR_CONTENT_OFFSET + TAB_BAR_CONTENT_GAP,
              },
            ]}
          >
            <ResponsiveContent>
              <HomeReveal delay={140}>
              {accounts.length === 0 ? (
                <EmptyState
                  icon={<CreditCard size={28} color={colors.primaryText} strokeWidth={1.8} />}
                  title={t('noAccounts')}
                  hint={t('noAccountsHint')}
                  actions={
                    <Button
                      title={t('createFirstAccount')}
                      onPress={openAccountModal}
                      leftIcon={<Plus size={17} color={colors.onPrimary} strokeWidth={2.6} />}
                    />
                  }
                />
              ) : (
                <>
                  <AccountCarousel
                    accounts={accounts}
                    totalBalance={totalBalance}
                    isBalanceVisible={isBalanceVisible}
                    selectedFilterAccountId={selectedFilterAccountId}
                    onSelectAccountFilter={handleSelectAccountFilter}
                    onOpenCreateAccountModal={openAccountModal}
                    showNewAccount={false}
                  />

                  <RecentTransactionsList
                    transactions={transactions}
                    isBalanceVisible={isBalanceVisible}
                    selectedFilterAccountId={selectedFilterAccountId}
                    selectedAccountName={selectedAccountName}
                    defaultAccountId={accounts[0]?.id}
                    onRegisterFirstMovement={() => openTransactionModal('EXPENSE')}
                  />

                  <HomeReviewCard />
                </>
              )}
              </HomeReveal>
            </ResponsiveContent>
          </View>
        </View>
      </Animated.ScrollView>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.statusBarOverlay,
          { height: insets.top, backgroundColor: heroGradient.colors[0] },
          statusBarStyle,
        ]}
      />

        <BottomFade color={colors.sheet} />
      </Animated.View>

      <Animated.View
        style={[styles.fill, styles.skeletonOverlay, skeletonStyle]}
        pointerEvents={showSkeleton ? 'auto' : 'none'}
      >
        <DashboardSkeleton />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  skeletonOverlay: {
    zIndex: 5,
  },
  statusBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroZone: {
    paddingHorizontal: 24,
    paddingBottom: 80,
  },
  sheetStack: {
    flexGrow: 1,
    marginTop: -72,
  },
  summaryReveal: {
    position: 'relative',
    zIndex: 2,
  },
  sheet: {
    position: 'relative',
    zIndex: 1,
    flexGrow: 1,
    marginTop: -40,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 64,
  },
});
