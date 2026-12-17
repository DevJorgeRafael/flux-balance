import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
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
import { useDashboard } from '@/context/DashboardContext';
import { APP_TABS } from './tabConfig';
import { TabButton, TAB_SPRING } from './TabButton';
import { markPerfStart } from './performanceMetrics';
import {
  TAB_BAR_ACTION_GAP,
  TAB_BAR_ACTION_SIZE,
  TAB_BAR_BOTTOM_MARGIN,
  TAB_BAR_CONTENT_OFFSET,
  TAB_BAR_HEIGHT,
  TAB_BAR_HORIZONTAL_MARGIN,
  TAB_BAR_TAB_HEIGHT,
} from './tabBarLayout';

const BAR_OPACITY = 0.94;
/** Tinte del acento para la píldora del tab activo en modo claro. */
const ACTIVE_PILL_TINT = 0.15;
const KEYBOARD_ANIMATION_DURATION = 180;
const PILL_STRETCH_EASING = Easing.bezier(0.23, 1, 0.32, 1);
const PILL_STRETCH_DURATION = 90;
const PILL_STRETCH_RETURN = { duration: 240, dampingRatio: 0.7 };
const PILL_STRETCH_DISTANCE = 360;
const PILL_STRETCH_X = 0.06;
const PILL_STRETCH_Y = 0.03;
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

export function AppTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const colors = useColors();
  const { isDark } = useThemeMode();
  const { isExpanded } = useResponsiveLayout();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const { openTransactionModal } = useDashboard();
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name;
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [tabLayouts, setTabLayouts] = useState<Record<string, TabLayout>>({});
  const [previewRoute, setPreviewRoute] = useState<string | undefined>(undefined);
  const previousRouteRef = useRef<string | undefined>(undefined);
  const pendingRouteRef = useRef<string | undefined>(undefined);
  const pressCommittedRef = useRef(false);
  const hasPillPositionRef = useRef(false);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillStretch = useSharedValue(0);
  const highlightedRoute = previewRoute ?? activeRouteName;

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

  const handleTabLayout = useCallback((routeName: string, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setTabLayouts((current) => {
      const existing = current[routeName];
      if (existing && existing.x === x && existing.width === width) return current;
      return { ...current, [routeName]: { x, width } };
    });
  }, []);

  const movePillTo = useCallback(
    (layout: TabLayout) => {
      const currentX = pillX.get();
      pillWidth.set(layout.width);
      if (reduceMotion) {
        pillStretch.set(0);
        pillX.set(layout.x);
        return;
      }

      const travel = Math.abs(layout.x - currentX);
      if (travel > 1) {
        const strength = Math.min(travel / PILL_STRETCH_DISTANCE, 1);
        pillStretch.set(
          withSequence(
            withTiming(strength, {
              duration: PILL_STRETCH_DURATION,
              easing: PILL_STRETCH_EASING,
            }),
            withSpring(0, PILL_STRETCH_RETURN),
          ),
        );
        pillX.set(withSpring(layout.x, TAB_SPRING));
      } else {
        pillStretch.set(withSpring(0, { duration: 200, dampingRatio: 1 }));
      }
    },
    [pillWidth, pillX, pillStretch, reduceMotion],
  );

  useLayoutEffect(() => {
    if (!activeRouteName) return;
    const layout = tabLayouts[activeRouteName];
    if (!layout) return;

    const routeChanged = previousRouteRef.current !== activeRouteName;
    if (!routeChanged && pendingRouteRef.current) return;

    previousRouteRef.current = activeRouteName;
    if (routeChanged) {
      const wasPreviewed = pendingRouteRef.current === activeRouteName;
      pendingRouteRef.current = undefined;
      setPreviewRoute(undefined);
      if (wasPreviewed) {
        hasPillPositionRef.current = true;
        pillWidth.set(layout.width);
        return;
      }
    }

    const shouldAnimate = routeChanged && hasPillPositionRef.current && !reduceMotion;
    hasPillPositionRef.current = true;

    if (shouldAnimate) {
      movePillTo(layout);
    } else {
      pillWidth.set(layout.width);
      pillX.set(layout.x);
      pillStretch.set(0);
    }
  }, [
    activeRouteName,
    movePillTo,
    pillStretch,
    pillWidth,
    pillX,
    reduceMotion,
    tabLayouts,
  ]);

  const handleTabPressIn = (routeName: string) => {
    pressCommittedRef.current = false;
    if (routeName === activeRouteName) return;

    const layout = tabLayouts[routeName];
    if (!layout) return;

    pendingRouteRef.current = routeName;
    setPreviewRoute(routeName);
    if (hasPillPositionRef.current) {
      movePillTo(layout);
    } else {
      hasPillPositionRef.current = true;
      pillWidth.set(layout.width);
      pillX.set(layout.x);
      pillStretch.set(0);
    }
  };

  const handleTabPress = (routeKey: string) => {
    pressCommittedRef.current = true;
    navigateToTab(routeKey);
  };

  const handleTabPressOut = (routeName: string) => {
    queueMicrotask(() => {
      if (pressCommittedRef.current || pendingRouteRef.current !== routeName) return;

      pendingRouteRef.current = undefined;
      setPreviewRoute(undefined);
      if (!activeRouteName) return;
      const layout = tabLayouts[activeRouteName];
      if (layout) movePillTo(layout);
    });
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
                label={t(tab.labelKey)}
                icon={tab.icon}
                focused={activeRouteName === tab.route}
                highlighted={highlightedRoute === tab.route}
                accentColor={colors.primaryText}
                inactiveColor={colors.textLight}
                reduceMotion={reduceMotion}
                onPress={() => handleTabPress(route.key)}
                onPressIn={() => handleTabPressIn(tab.route)}
                onPressOut={() => handleTabPressOut(tab.route)}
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
