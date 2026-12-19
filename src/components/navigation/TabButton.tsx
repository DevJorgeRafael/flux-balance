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
import { Path, Svg } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import Plus from 'lucide-react-native/icons/plus';
import { radius } from '@/components/ui/theme';
import {
  TAB_BAR_ACTION_GAP,
  TAB_BAR_ACTION_SIZE,
  TAB_BAR_TAB_HEIGHT,
} from './tabBarLayout';

const HOUSE_FILLED =
  'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8z';

const CREDIT_CARD_FILLED =
  'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M2 9h20v2H2z M5 13h4v2H5z';

const SETTINGS_OUTLINE_PATH =
  'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915';
const SETTINGS_FILLED = `${SETTINGS_OUTLINE_PATH} M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z`;

interface FilledIconProps {
  route: string;
  color: string;
}

function FilledIcon({ route, color }: FilledIconProps) {
  const size = route === 'stats' ? 20 : route === 'accounts' ? 23 : 22;

  if (route === 'index') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={HOUSE_FILLED} fill={color} fillRule="evenodd" />
      </Svg>
    );
  }

  if (route === 'accounts') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={CREDIT_CARD_FILLED} fill={color} fillRule="evenodd" />
      </Svg>
    );
  }

  if (route === 'stats') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M3 3v16a2 2 0 0 0 2 2h16"
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path
          d="M18 17V9M13 17V5M8 17v-3"
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={SETTINGS_FILLED} fill={color} fillRule="evenodd" />
    </Svg>
  );
}

function StatsOutlineIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M3 3v16a2 2 0 0 0 2 2h16"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M18 17V9M13 17V5M8 17v-3"
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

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
  route: string;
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
  route,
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
            {route === 'stats' ? (
              <StatsOutlineIcon color={inactiveColor} />
            ) : (
              <Icon size={20} color={inactiveColor} strokeWidth={2} />
            )}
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
            <FilledIcon route={route} color={accentColor} />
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
