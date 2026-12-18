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
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Plus from 'lucide-react-native/icons/plus';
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
import { TabButton } from './TabButton';
import { markPerfStart } from './performanceMetrics';
import {
  PILL_SETTLE,
  PILL_SQUASH_DURATION,
  PILL_SQUASH_FACTOR,
  PILL_STRETCH_DISTANCE,
  PILL_STRETCH_DURATION,
  PILL_STRETCH_X,
  PILL_STRETCH_Y,
  TAB_BAR_ACTION_GAP,
  TAB_BAR_ACTION_SIZE,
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
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name;
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const tabLayoutsRef = useRef<Record<string, TabLayout>>({});
  const activeRouteRef = useRef(activeRouteName);
  const previousRouteRef = useRef<string | undefined>(undefined);
  const navigatedRouteRef = useRef<string | undefined>(undefined);
  const appliedLayoutRef = useRef<TabLayout | null>(null);
  const hasPillPositionRef = useRef(false);
  const pendingMeasureRef = useRef(false);
  const barRef = useRef<React.ComponentRef<typeof View>>(null);
  const tabRefs = useRef<Record<string, React.ComponentRef<typeof View> | null>>({});
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillStretch = useSharedValue(0);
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

  const movePillTo = useCallback(
    (layout: TabLayout) => {
      if (reduceMotion) {
        pillStretch.set(0);
        pillWidth.set(layout.width);
        pillX.set(layout.x);
        return;
      }

      const travel = Math.abs(layout.x - pillX.get());
      pillWidth.set(withSpring(layout.width, TAB_PILL_SPRING));
      pillX.set(withSpring(layout.x, TAB_PILL_SPRING));

      if (travel <= 1) {
        pillStretch.set(0);
        return;
      }

      const strength = Math.min(travel / PILL_STRETCH_DISTANCE, 1);
      pillStretch.set(
        withSequence(
          withTiming(strength, {
            duration: PILL_STRETCH_DURATION,
            easing: TAB_EASE_OUT,
          }),
          withTiming(-PILL_SQUASH_FACTOR * strength, {
            duration: PILL_SQUASH_DURATION,
            easing: TAB_EASE_OUT,
          }),
          withSpring(0, PILL_SETTLE),
        ),
      );
    },
    [pillStretch, pillWidth, pillX, reduceMotion],
  );

  const handleTabLayout = useCallback(
    (routeName: string, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const existing = tabLayoutsRef.current[routeName];
      if (existing && existing.x === x && existing.width === width) return;
      tabLayoutsRef.current[routeName] = { x, width };

      if (routeName !== activeRouteRef.current || pendingMeasureRef.current) return;

      if (!hasPillPositionRef.current) {
        previousRouteRef.current = routeName;
        appliedLayoutRef.current = { x, width };
        hasPillPositionRef.current = true;
        pillWidth.set(width);
        pillX.set(x);
        return;
      }

      const applied = appliedLayoutRef.current;
      if (applied && (applied.width !== width || applied.x !== x)) {
        appliedLayoutRef.current = { x, width };
        movePillTo({ x, width });
      }
    },
    [movePillTo, pillWidth, pillX],
  );

  useLayoutEffect(() => {
    activeRouteRef.current = activeRouteName;
  }, [activeRouteName]);

  useLayoutEffect(() => {
    if (!activeRouteName) return;
    if (previousRouteRef.current === activeRouteName) return;

    const cachedLayout = tabLayoutsRef.current[activeRouteName];
    if (!hasPillPositionRef.current) {
      if (!cachedLayout) return;
      previousRouteRef.current = activeRouteName;
      appliedLayoutRef.current = cachedLayout;
      hasPillPositionRef.current = true;
      pillWidth.set(cachedLayout.width);
      pillX.set(cachedLayout.x);
      return;
    }

    previousRouteRef.current = activeRouteName;
    pendingMeasureRef.current = true;
    applyTabSelection(activeRouteName);

    const commitLayout = (layout: TabLayout) => {
      pendingMeasureRef.current = false;
      appliedLayoutRef.current = layout;
      movePillTo(layout);
    };

    const tabRef = tabRefs.current[activeRouteName];
    const bar = barRef.current;
    if (tabRef && bar) {
      tabRef.measureLayout(
        bar,
        (x, _y, width) => commitLayout({ x, width }),
        () => {
          if (cachedLayout) commitLayout(cachedLayout);
          else pendingMeasureRef.current = false;
        },
      );
      return;
    }

    if (cachedLayout) commitLayout(cachedLayout);
    else pendingMeasureRef.current = false;
  }, [activeRouteName, applyTabSelection, movePillTo, pillWidth, pillX]);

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

  const handleTabPressIn = (routeName: string, routeKey: string) => {
    navigatedRouteRef.current = undefined;
    if (routeName === activeRouteName) return;

    navigatedRouteRef.current = routeName;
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
    const width = pillWidth.get();
    const stretch = pillStretch.get();
    return {
      opacity: width > 0 ? 1 : 0,
      width,
      transform: [
        { translateX: pillX.get() },
        { scaleX: 1 + stretch * PILL_STRETCH_X },
        { scaleY: 1 - stretch * PILL_STRETCH_Y },
      ],
    };
  });

  const pillColor = isDark ? colors.cardRaised : withAlpha(colors.primary, ACTIVE_PILL_TINT);
  const barColor = withAlpha(colors.surface, BAR_OPACITY);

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
          ref={barRef}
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
          {APP_TABS.map((tab) => {
            const route = state.routes.find((item) => item.name === tab.route);
            if (!route) return null;

            return (
              <TabButton
                key={tab.route}
                ref={(view) => {
                  tabRefs.current[tab.route] = view;
                }}
                label={t(tab.labelKey)}
                icon={tab.icon}
                focused={activeRouteName === tab.route}
                selection={tabSelections[tab.route]}
                accentColor={colors.primaryText}
                inactiveColor={colors.textLight}
                reduceMotion={reduceMotion}
                onPress={() => handleTabPress(tab.route, route.key)}
                onPressIn={() => handleTabPressIn(tab.route, route.key)}
                onLayout={(event) => handleTabLayout(tab.route, event)}
              />
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            markPerfStart('transactionModalOpen');
            openTransactionModal('EXPENSE');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('newMovement')}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.primary },
            getFloatingShadow(isDark, colors.shadow),
            pressed && styles.actionPressed,
          ]}
        >
          <Plus size={28} color={colors.onPrimary} strokeWidth={2.6} />
        </Pressable>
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
    gap: TAB_BAR_ACTION_GAP,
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
    justifyContent: 'space-between',
    paddingHorizontal: TAB_BAR_INSET,
  },
  tabPill: {
    position: 'absolute',
    top: TAB_BAR_INSET,
    left: 0,
    height: TAB_BAR_TAB_HEIGHT,
    borderRadius: radius.full,
  },
  action: {
    width: TAB_BAR_ACTION_SIZE,
    height: TAB_BAR_ACTION_SIZE,
    borderRadius: TAB_BAR_ACTION_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    transform: [{ scale: 0.94 }],
  },
});
