import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { radius } from '@/components/ui/theme';
import {
  TAB_ANIMATION_DURATION,
  TAB_BAR_TAB_HEIGHT,
  TAB_EASE_OUT,
} from './tabBarLayout';

interface TabButtonProps {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  selection: SharedValue<number>;
  accentColor: string;
  inactiveColor: string;
  reduceMotion: boolean;
  onPress: () => void;
  onPressIn: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

export const TabButton = React.forwardRef<React.ComponentRef<typeof View>, TabButtonProps>(function TabButton(
  {
    label,
    icon: Icon,
    focused,
    selection,
    accentColor,
    inactiveColor,
    reduceMotion,
    onPress,
    onPressIn,
    onLayout,
  },
  ref,
) {
  const inactiveStyle = useAnimatedStyle(() => ({
    opacity: 1 - selection.get(),
  }));

  const activeStyle = useAnimatedStyle(() => {
    const progress = selection.get();
    return {
      opacity: progress,
      transform: [{ scale: 0.96 + progress * 0.04 }],
    };
  });

  return (
    <View ref={ref} style={styles.tab} onLayout={onLayout}>
      <Animated.View
        layout={
          reduceMotion
            ? undefined
            : LinearTransition.duration(TAB_ANIMATION_DURATION).easing(TAB_EASE_OUT)
        }
      >
        <Pressable
          onPress={onPress}
          onPressIn={onPressIn}
          accessibilityRole="tab"
          accessibilityLabel={label}
          accessibilityState={{ selected: focused }}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          style={({ pressed }) => [
            styles.tabPressable,
            focused && styles.tabPressableFocused,
            pressed && styles.tabPressed,
          ]}
        >
          <View style={styles.tabContent}>
            <View style={styles.iconStack}>
              <Animated.View style={[styles.iconLayer, inactiveStyle]}>
                <Icon size={20} color={inactiveColor} strokeWidth={2} />
              </Animated.View>
              <Animated.View
                pointerEvents="none"
                style={[styles.iconLayer, activeStyle]}
              >
                <Icon size={20} color={accentColor} strokeWidth={2.4} />
              </Animated.View>
            </View>

            {focused && (
              <Animated.Text
                entering={reduceMotion ? undefined : FadeIn.duration(160)}
                exiting={reduceMotion ? undefined : FadeOut.duration(120)}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.tabLabel, { color: accentColor }]}
              >
                {label}
              </Animated.Text>
            )}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  tab: {
    alignSelf: 'center',
  },
  tabPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    height: TAB_BAR_TAB_HEIGHT,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  tabPressableFocused: {
    paddingHorizontal: 18,
  },
  tabPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconStack: {
    width: 20,
    height: 20,
  },
  iconLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
});
