import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import layerMeta from '@/assets/images/logos-app/logo-splash-layers.json';
import {
  SPLASH_EYE_CENTER,
  SPLASH_EYE_PATH,
  SPLASH_SLOT_CENTER,
  SPLASH_SLOT_PATH,
  SPLASH_SVG_BODY,
} from './splashPaths';
import { SPLASH_TIMELINE } from './splashTiming';

const LOGO_WIDTH = 200;
const LOGO_SCALE = LOGO_WIDTH / layerMeta.source.width;
const BODY = {
  width: layerMeta.body.width * LOGO_SCALE,
  height: layerMeta.body.height * LOGO_SCALE,
};
const SLOT_OFFSET = {
  x: SPLASH_SLOT_CENTER.x * LOGO_SCALE - BODY.width / 2,
  y: SPLASH_SLOT_CENTER.y * LOGO_SCALE - BODY.height / 2,
};
const EYE_OFFSET = {
  x: SPLASH_EYE_CENTER.x * LOGO_SCALE - BODY.width / 2,
  y: SPLASH_EYE_CENTER.y * LOGO_SCALE - BODY.height / 2,
};

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function segment(value: number, start: number, end: number): number {
  'worklet';
  return clamp01((value - start) / (end - start));
}

export function SplashSlot({ progress }: { progress: SharedValue<number> }) {
  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const open = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.slotOpenStart, SPLASH_TIMELINE.dropEnd)
    );
    const clamp = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)
    );
    const reopen = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.slotReopenStart, SPLASH_TIMELINE.popEnd)
    );

    return {
      transform: [
        { translateX: SLOT_OFFSET.x },
        { translateY: SLOT_OFFSET.y + 4 * open - 2 * clamp },
        { scaleY: 1 + 0.9 * open - 0.35 * clamp + 0.6 * reopen },
        { translateX: -SLOT_OFFSET.x },
        { translateY: -SLOT_OFFSET.y },
      ],
    };
  });

  return (
    <Animated.View style={[styles.partOverlay, animatedStyle]} pointerEvents="none">
      <Svg
        width={BODY.width}
        height={BODY.height}
        viewBox={`0 0 ${SPLASH_SVG_BODY.width} ${SPLASH_SVG_BODY.height}`}
        style={styles.image}
      >
        <Path d={SPLASH_SLOT_PATH} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

export function SplashEye({ progress }: { progress: SharedValue<number> }) {
  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const first = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)
    );
    const stroll = 0.6 * Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.swallowEnd, SPLASH_TIMELINE.walkEnd)
    );
    const second = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd)
    );
    const after = 0.5 * Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.popEnd, SPLASH_TIMELINE.flightEnd)
    );
    const blink = Math.max(first, stroll, 0.85 * second, after);

    return {
      transform: [
        { translateX: EYE_OFFSET.x },
        { translateY: EYE_OFFSET.y + 2 * blink },
        { scaleX: 1 + 0.14 * blink },
        { scaleY: 1 - 0.88 * blink },
        { translateX: -EYE_OFFSET.x },
        { translateY: -EYE_OFFSET.y },
      ],
    };
  });

  return (
    <Animated.View style={[styles.partOverlay, animatedStyle]} pointerEvents="none">
      <Svg
        width={BODY.width}
        height={BODY.height}
        viewBox={`0 0 ${SPLASH_SVG_BODY.width} ${SPLASH_SVG_BODY.height}`}
        style={styles.image}
      >
        <Path d={SPLASH_EYE_PATH} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  partOverlay: {
    ...StyleSheet.absoluteFill,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
