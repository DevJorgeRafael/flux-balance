import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CONTENT_MAX_WIDTH,
  radius,
  useColors,
  useReduceMotion,
  useResponsiveLayout,
  useThemeMode,
  withAlpha,
} from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboardStore } from '@/store/dashboardStore';
import { APP_TABS } from './tabConfig';
import { TabBarAction, TabButton } from './TabButton';
import { markPerfStart } from './performanceMetrics';
import {
  PILL_DEFORM_FACTOR,
  PILL_EXTRA_WIDTH,
  PILL_LEAD_DURATION,
  PILL_REBOUND_GAIN,
  PILL_STRETCH_X,
  PILL_STRETCH_Y,
  TAB_BAR_BOTTOM_MARGIN,
  TAB_BAR_CONTENT_OFFSET,
  TAB_BAR_HEIGHT,
  TAB_BAR_HORIZONTAL_MARGIN,
  TAB_BAR_TAB_HEIGHT,
  TAB_EASE_OUT,
  TAB_PILL_SPRING,
  TAB_SELECTION_DURATION,
} from './tabBarLayout';

const BAR_OPACITY = 0.94;
/** Tinte del acento para la píldora del tab activo en modo claro. */
const ACTIVE_PILL_TINT = 0.15;
const KEYBOARD_ANIMATION_DURATION = 180;
const TAB_BAR_INSET = (TAB_BAR_HEIGHT - TAB_BAR_TAB_HEIGHT) / 2;
const TAB_BAR_HORIZONTAL_PADDING = TAB_BAR_INSET + PILL_EXTRA_WIDTH / 2;

function getFloatingShadow(isDark: boolean, shadowColor: string): ViewStyle {
  if (Platform.OS === 'android') {
    return {
      boxShadow: isDark
        ? `0px 6px 18px ${withAlpha(shadowColor, 0.6)}`
        : `0px 6px 16px ${withAlpha(shadowColor, 0.16)}`,
    };
  }

  return {
    shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.5 : 0.16,
    shadowRadius: 16,
  };
}

interface TabLayout {
  x: number;
  width: number;
}

interface SyncDispatchNavigation {
  dispatchSync?: (action: {
    type: 'NAVIGATE';
    payload: { name: string; params?: object };
  }) => void;
}

export function AppTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const { isExpanded } = useResponsiveLayout();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const openTransactionModal = useDashboardStore((state) => state.openTransactionModal);
  const openAccountModal = useDashboardStore((state) => state.openAccountModal);
  const hasAccounts = useDashboardStore((state) => state.accounts.length > 0);
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name;
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const tabLayoutsRef = useRef<Record<string, TabLayout>>({});
  const activeRouteRef = useRef(activeRouteName);
  const previousRouteRef = useRef<string | undefined>(undefined);
  const navigatedRouteRef = useRef<string | undefined>(undefined);
  const appliedLayoutRef = useRef<TabLayout | null>(null);
  const hasPillPositionRef = useRef(false);
  const barWidthRef = useRef(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillTargetX = useSharedValue(0);
  const pillTravel = useSharedValue(0);
  const pillStretch = useDerivedValue(() => {
    const distance = pillTravel.get();
    if (distance <= 1) return 0;
    const remaining = Math.abs(pillTargetX.get() - pillX.get());
    const offset = remaining / distance;
    const shaped =
      offset <= 1
        ? Math.pow(Math.max(offset, 0), 1.5)
        : -Math.sqrt(offset - 1) * PILL_REBOUND_GAIN;
    return -PILL_DEFORM_FACTOR * shaped;
  });
  const indexSelection = useSharedValue(activeRouteName === 'index' ? 1 : 0);
  const accountsSelection = useSharedValue(activeRouteName === 'accounts' ? 1 : 0);
  const statsSelection = useSharedValue(activeRouteName === 'stats' ? 1 : 0);
  const settingsSelection = useSharedValue(activeRouteName === 'settings' ? 1 : 0);
  const tabSelections = useMemo<Record<string, SharedValue<number>>>(
    () => ({
      index: indexSelection,
      accounts: accountsSelection,
      stats: statsSelection,
      settings: settingsSelection,
    }),
    [accountsSelection, indexSelection, settingsSelection, statsSelection],
  );

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    const hiddenOffset = TAB_BAR_CONTENT_OFFSET + insets.bottom;
    translateY.value = withTiming(isKeyboardVisible ? hiddenOffset : 0, {
      duration: KEYBOARD_ANIMATION_DURATION,
    });
    opacity.value = withTiming(isKeyboardVisible ? 0 : 1, {
      duration: KEYBOARD_ANIMATION_DURATION,
    });
  }, [insets.bottom, isKeyboardVisible, opacity, translateY]);

  const applyTabSelection = useCallback(
    (nextRoute: string) => {
      for (const tab of APP_TABS) {
        const selection = tabSelections[tab.route];
        if (!selection) continue;
        const target = tab.route === nextRoute ? 1 : 0;
        selection.set(
          reduceMotion
            ? target
            : withTiming(target, {
                duration: TAB_SELECTION_DURATION,
                easing: TAB_EASE_OUT,
              }),
        );
      }
    },
    [reduceMotion, tabSelections],
  );

  const getPillLayout = useCallback(
    (layout: TabLayout): TabLayout => ({
      x: layout.x - PILL_EXTRA_WIDTH / 2,
      width: layout.width + PILL_EXTRA_WIDTH,
    }),
    []
  );

  const handleBarLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const width = event.nativeEvent.layout.width;
      if (barWidthRef.current === width) return;
      barWidthRef.current = width;
      const route = activeRouteRef.current;
      if (!route || !hasPillPositionRef.current) return;
      const layout = tabLayoutsRef.current[route];
      if (!layout) return;
      appliedLayoutRef.current = layout;
      const pillLayout = getPillLayout(layout);
      pillWidth.set(pillLayout.width);
      pillX.set(pillLayout.x);
    },
    [getPillLayout, pillWidth, pillX],
  );

  const movePillTo = useCallback(
    (layout: TabLayout) => {
      const pillLayout = getPillLayout(layout);
      pillTargetX.set(pillLayout.x);
      pillTravel.set(0);
      if (reduceMotion) {
        pillWidth.set(pillLayout.width);
        pillX.set(pillLayout.x);
        return;
      }

      pillTravel.set(Math.abs(pillLayout.x - pillX.get()));
      pillWidth.set(withSpring(pillLayout.width, TAB_PILL_SPRING));
      pillX.set(withSpring(pillLayout.x, TAB_PILL_SPRING));
    },
    [getPillLayout, pillTravel, pillWidth, pillX, pillTargetX, reduceMotion],
  );

  const handleTabLayout = useCallback(
    (routeName: string, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const existing = tabLayoutsRef.current[routeName];
      if (existing && existing.x === x && existing.width === width) return;
      tabLayoutsRef.current[routeName] = { x, width };

      if (routeName !== activeRouteRef.current) return;

      if (!hasPillPositionRef.current) {
        previousRouteRef.current = routeName;
        appliedLayoutRef.current = { x, width };
        hasPillPositionRef.current = true;
        const pillLayout = getPillLayout({ x, width });
        pillWidth.set(pillLayout.width);
        pillX.set(pillLayout.x);
        return;
      }

      const applied = appliedLayoutRef.current;
      if (applied && (applied.width !== width || applied.x !== x)) {
        appliedLayoutRef.current = { x, width };
        movePillTo({ x, width });
      }
    },
    [getPillLayout, movePillTo, pillWidth, pillX],
  );

  useLayoutEffect(() => {
    activeRouteRef.current = activeRouteName;
  }, [activeRouteName]);

  useLayoutEffect(() => {
    if (!activeRouteName) return;
    if (previousRouteRef.current === activeRouteName) return;

    const layout = tabLayoutsRef.current[activeRouteName];
    if (!hasPillPositionRef.current) {
      if (!layout) return;
      previousRouteRef.current = activeRouteName;
      appliedLayoutRef.current = layout;
      hasPillPositionRef.current = true;
      const pillLayout = getPillLayout(layout);
      pillWidth.set(pillLayout.width);
      pillX.set(pillLayout.x);
      return;
    }

    previousRouteRef.current = activeRouteName;
    applyTabSelection(activeRouteName);
    if (layout) {
      appliedLayoutRef.current = layout;
      movePillTo(layout);
    }
  }, [activeRouteName, applyTabSelection, getPillLayout, movePillTo, pillWidth, pillX]);

  const navigateToTabNow = useCallback(
    (routeKey: string) => {
      const route = state.routes.find((item) => item.key === routeKey);
      const focusedRouteKey = state.routes[state.index]?.key;
      const focusedDescriptor = focusedRouteKey ? descriptors[focusedRouteKey] : undefined;
      const dispatchSync = (
        focusedDescriptor?.navigation as unknown as SyncDispatchNavigation | undefined
      )?.dispatchSync;
      if (route && dispatchSync) {
        dispatchSync({
          type: 'NAVIGATE',
          payload: { name: route.name, params: route.params },
        });
        return;
      }
      navigateToTab(routeKey);
    },
    [descriptors, navigateToTab, state.index, state.routes],
  );

  const leadPillTo = useCallback(
    (routeName: string) => {
      if (reduceMotion || !hasPillPositionRef.current) return;
      const layout = tabLayoutsRef.current[routeName];
      if (!layout) return;

      const pillLayout = getPillLayout(layout);
      const timing = { duration: PILL_LEAD_DURATION, easing: Easing.linear };
      pillWidth.set(withTiming(pillLayout.width, timing));
      pillX.set(withTiming(pillLayout.x, timing));
    },
    [getPillLayout, pillWidth, pillX, reduceMotion],
  );

  const handleTabPressIn = (routeName: string, routeKey: string) => {
    navigatedRouteRef.current = undefined;
    if (routeName === activeRouteName) return;

    navigatedRouteRef.current = routeName;
    leadPillTo(routeName);
    navigateToTabNow(routeKey);
  };

  const handleTabPress = (routeName: string, routeKey: string) => {
    if (navigatedRouteRef.current === routeName) {
      navigatedRouteRef.current = undefined;
      return;
    }
    navigateToTabNow(routeKey);
  };

  const animatedRowStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const pillStyle = useAnimatedStyle(() => {
    const stretch = pillStretch.get();
    const width = pillWidth.get() * (1 + stretch * PILL_STRETCH_X);
    const height = TAB_BAR_TAB_HEIGHT * (1 - stretch * PILL_STRETCH_Y);
    return {
      opacity: width > 0 ? 1 : 0,
      width,
      height,
      top: TAB_BAR_INSET - (height - TAB_BAR_TAB_HEIGHT) / 2,
      transform: [{ translateX: pillX.get() }],
    };
  });

  const pillColor = isDark ? colors.cardRaised : withAlpha(colors.primary, ACTIVE_PILL_TINT);
  const barColor = withAlpha(colors.surface, BAR_OPACITY);

  const renderTab = (tab: (typeof APP_TABS)[number]) => {
    const route = state.routes.find((item) => item.name === tab.route);
    if (!route) return null;

    return (
      <TabButton
        key={tab.route}
        route={tab.route}
        label={t(tab.labelKey)}
        icon={tab.icon}
        focused={activeRouteName === tab.route}
        selection={tabSelections[tab.route]}
        accentColor={colors.primaryText}
        inactiveColor={colors.textLight}
        onPress={() => handleTabPress(tab.route, route.key)}
        onPressIn={() => handleTabPressIn(tab.route, route.key)}
        onLayout={(event) => handleTabLayout(tab.route, event)}
      />
    );
  };

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.row,
          { paddingBottom: insets.bottom + TAB_BAR_BOTTOM_MARGIN },
          isExpanded && styles.rowExpanded,
          animatedRowStyle,
        ]}
      >
        <View
          onLayout={handleBarLayout}
          style={[
            styles.bar,
            { backgroundColor: barColor },
            getFloatingShadow(isDark, colors.shadow),
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[styles.tabPill, { backgroundColor: pillColor }, pillStyle]}
          />
          {APP_TABS.slice(0, 2).map(renderTab)}
          <TabBarAction
            label={hasAccounts ? t('newMovement') : t('createFirstAccount')}
            backgroundColor={colors.primary}
            iconColor={colors.onPrimary}
            shadow={getFloatingShadow(isDark, colors.shadow)}
            onPress={() => {
              if (!hasAccounts) {
                openAccountModal();
                return;
              }
              markPerfStart('transactionModalOpen');
              openTransactionModal('EXPENSE');
            }}
          />
          {APP_TABS.slice(2).map(renderTab)}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    elevation: 20,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: TAB_BAR_HORIZONTAL_MARGIN,
  },
  rowExpanded: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
  },
  bar: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: TAB_BAR_HORIZONTAL_PADDING,
  },
  tabPill: {
    position: 'absolute',
    top: TAB_BAR_INSET,
    left: 0,
    height: TAB_BAR_TAB_HEIGHT,
    borderRadius: radius.full,
  },
});
