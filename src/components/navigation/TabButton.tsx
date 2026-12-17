import React, { useLayoutEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { radius } from '@/components/ui/theme';
import { TAB_BAR_TAB_HEIGHT } from './tabBarLayout';

export const TAB_SPRING = {
  duration: 280,
  dampingRatio: 0.88,
  overshootClamping: true,
};

interface TabButtonProps {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  highlighted: boolean;
  accentColor: string;
  inactiveColor: string;
  reduceMotion: boolean;
  onPress: () => void;
  onPressIn: () => void;
  onPressOut: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

export function TabButton({
  label,
  icon: Icon,
  focused,
  highlighted,
  accentColor,
  inactiveColor,
  reduceMotion,
  onPress,
  onPressIn,
  onPressOut,
  onLayout,
}: TabButtonProps) {
  const selection = useSharedValue(highlighted ? 1 : 0);

  useLayoutEffect(() => {
    const target = highlighted ? 1 : 0;
    selection.set(reduceMotion ? target : withSpring(target, TAB_SPRING));
  }, [highlighted, reduceMotion, selection]);

  const inactiveStyle = useAnimatedStyle(() => ({
    opacity: 1 - selection.get(),
  }));

  const activeStyle = useAnimatedStyle(() => {
    const progress = selection.get();
    return {
      opacity: progress,
      transform: [{ scale: 0.94 + progress * 0.06 }],
    };
  });

  return (
    <View style={styles.tab} onLayout={onLayout}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        style={styles.tabPressable}
      >
        <View style={styles.tabContent}>
          <Animated.View style={[styles.tabContentLayer, inactiveStyle]}>
            <Icon size={20} color={inactiveColor} strokeWidth={2} />

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[styles.tabLabel, { color: inactiveColor }]}
            >
              {label}
            </Text>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.tabContentLayer,
              styles.tabContentActive,
              activeStyle,
            ]}
          >
            <Icon size={20} color={accentColor} strokeWidth={2.4} />

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[styles.tabLabel, { color: accentColor }]}
            >
              {label}
            </Text>
          </Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    height: TAB_BAR_TAB_HEIGHT,
    alignSelf: 'center',
  },
  tabPressable: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContentLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabContentActive: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  tabLabel: {
    maxWidth: '100%',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: -0.1,
    textAlign: 'center',
  },
});
