import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import Plus from 'lucide-react-native/icons/plus';
import { radius } from '@/components/ui/theme';
import {
  TAB_BAR_ACTION_GAP,
  TAB_BAR_ACTION_SIZE,
  TAB_BAR_TAB_HEIGHT,
} from './tabBarLayout';

interface TabBarActionProps {
  label: string;
  backgroundColor: string;
  iconColor: string;
  shadow: ViewStyle;
  onPress: () => void;
}

export function TabBarAction({
  label,
  backgroundColor,
  iconColor,
  shadow,
  onPress,
}: TabBarActionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor },
        shadow,
        pressed && styles.actionPressed,
      ]}
    >
      <Plus size={28} color={iconColor} strokeWidth={2.6} />
    </Pressable>
  );
}

interface TabButtonProps {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  selection: SharedValue<number>;
  accentColor: string;
  inactiveColor: string;
  onPress: () => void;
  onPressIn: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

export function TabButton({
  label,
  icon: Icon,
  focused,
  selection,
  accentColor,
  inactiveColor,
  onPress,
  onPressIn,
  onLayout,
}: TabButtonProps) {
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
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        style={({ pressed }) => [styles.tabPressable, pressed && styles.tabPressed]}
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
            style={[styles.tabContentLayer, styles.tabContentActive, activeStyle]}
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
  tabPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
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
  action: {
    width: TAB_BAR_ACTION_SIZE,
    height: TAB_BAR_ACTION_SIZE,
    borderRadius: TAB_BAR_ACTION_SIZE / 2,
    flexShrink: 0,
    marginHorizontal: TAB_BAR_ACTION_GAP / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    transform: [{ scale: 0.94 }],
  },
});
