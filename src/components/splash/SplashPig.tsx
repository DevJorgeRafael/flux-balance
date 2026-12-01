import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import layerMeta from '@/assets/images/logos-app/logo-splash-layers.json';
import {
  SPLASH_BODY_PATH,
  SPLASH_COIN_PATH,
  SPLASH_SVG_BODY,
  SPLASH_SVG_COIN,
} from './splashPaths';
import { SplashEye, SplashSlot } from './SplashParts';
import { SPLASH_TIMELINE } from './splashTiming';

export type SplashPigMode = 'story' | 'fade' | 'reduced';

const LOGO_WIDTH = 200;
const LOGO_SCALE = LOGO_WIDTH / layerMeta.source.width;
const LOGO_HEIGHT = layerMeta.source.height * LOGO_SCALE;

const BODY = {
  left: layerMeta.body.left * LOGO_SCALE,
  top: layerMeta.body.top * LOGO_SCALE,
  width: layerMeta.body.width * LOGO_SCALE,
  height: layerMeta.body.height * LOGO_SCALE,
};

const COIN = {
  left: layerMeta.coin.left * LOGO_SCALE,
  top: layerMeta.coin.top * LOGO_SCALE,
  width: layerMeta.coin.width * LOGO_SCALE,
  height: layerMeta.coin.height * LOGO_SCALE,
};

const COIN_CENTER = {
  x: COIN.left + COIN.width / 2,
  y: COIN.top + COIN.height / 2,
};

const SLOT = {
  x: layerMeta.slot.x * LOGO_SCALE,
  y: layerMeta.slot.y * LOGO_SCALE,
};

const DROP_X = SLOT.x - COIN_CENTER.x;
const DROP_Y = SLOT.y - COIN_CENTER.y;

export function coinFlightOffset(width: number, height: number, topInset: number) {
  const containerLeft = (width - LOGO_WIDTH) / 2;
  const containerTop = (height - LOGO_HEIGHT) / 2;
  return {
    x: width / 2 - containerLeft - SLOT.x,
    y: topInset + 24 - containerTop - SLOT.y,
  };
}
const RING_SIZE = 40;
const RING_LEFT = SLOT.x - BODY.left - RING_SIZE / 2;
const RING_TOP = SLOT.y - BODY.top - RING_SIZE / 2;
const RING_COLOR = '#FFFFFF';
const INTRO_EASING = Easing.inOut(Easing.sin);
const INTRO_SETTLE_EASING = Easing.out(Easing.cubic);
const INTRO_WEIGHT_IN_MS = 60;
const INTRO_WEIGHT_OUT_MS = 160;
const INTRO_HOP_MS = 900;
const INTRO_COIN_MS = 1100;

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function segment(value: number, start: number, end: number): number {
  'worklet';
  return clamp01((value - start) / (end - start));
}

function easeOutCubic(value: number): number {
  'worklet';
  return 1 - (1 - value) ** 3;
}

function easeInOutSine(value: number): number {
  'worklet';
  return -(Math.cos(Math.PI * value) - 1) / 2;
}

interface SplashPigProps {
  progress: SharedValue<number>;
  mode: SplashPigMode;
  idle: boolean;
  flightOffset: { x: number; y: number };
  onReady: () => void;
}

export function SplashPig({ progress, mode, idle, flightOffset, onReady }: SplashPigProps) {
  const readyCalled = useRef(false);
  const breath = useSharedValue(0);
  const float = useSharedValue(0);
  const idleWeight = useSharedValue(0);

  useEffect(() => {
    if (readyCalled.current) return;
    readyCalled.current = true;
    onReady();
  }, [onReady]);

  useEffect(() => {
    if (!idle || mode !== 'story') {
      cancelAnimation(breath);
      cancelAnimation(float);
      idleWeight.set(withTiming(0, { duration: INTRO_WEIGHT_OUT_MS, easing: INTRO_SETTLE_EASING }));
      breath.set(withTiming(0, { duration: INTRO_WEIGHT_OUT_MS, easing: INTRO_SETTLE_EASING }));
      float.set(withTiming(0, { duration: INTRO_WEIGHT_OUT_MS, easing: INTRO_SETTLE_EASING }));
      return;
    }

    idleWeight.set(withTiming(1, { duration: INTRO_WEIGHT_IN_MS, easing: INTRO_SETTLE_EASING }));
    breath.set(withRepeat(withTiming(1, { duration: INTRO_HOP_MS, easing: INTRO_EASING }), -1, true));
    float.set(withRepeat(withTiming(1, { duration: INTRO_COIN_MS, easing: INTRO_EASING }), -1, true));

    return () => {
      cancelAnimation(breath);
      cancelAnimation(float);
      cancelAnimation(idleWeight);
    };
  }, [breath, float, idle, idleWeight, mode]);

  const bodyStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const weight = idleWeight.get();
    const introBob = -7 * Math.sin(Math.PI * breath.get()) * weight;
    const introTilt = 2.5 * Math.sin(2 * Math.PI * breath.get()) * weight;
    const breathe = 1 + 0.025 * breath.get() * weight;

    if (mode !== 'story') {
      return {
        opacity: 1 - p,
        transform: [{ translateY: introBob }, { rotate: `${introTilt}deg` }, { scale: breathe }],
      };
    }

    const hop = Math.sin(Math.PI * segment(p, 0, SPLASH_TIMELINE.dropEnd));
    const squash = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.squashStart, SPLASH_TIMELINE.squashEnd)
    );
    const fade = easeInOutSine(
      segment(p, SPLASH_TIMELINE.pigFadeStart, SPLASH_TIMELINE.pigFadeEnd)
    );
    const launch = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.flightStart, SPLASH_TIMELINE.flightEnd)
    );
    const impact = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.impactEnd)
    );
    const sink = easeInOutSine(
      segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)
    );
    const walkPhase = segment(p, SPLASH_TIMELINE.swallowEnd, SPLASH_TIMELINE.walkEnd);
    const steps = Math.sin(2 * Math.PI * walkPhase);
    const walkWeight = Math.sin(Math.PI * walkPhase);
    const walkX = 8 * steps * walkWeight;
    const walkY = -4 * Math.abs(steps) * walkWeight;
    const walkTilt = 3 * steps * walkWeight;
    const recoil = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd)
    );
    const bodyFlip =
      24 * Math.sin(
        Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)
      ) -
      12 * recoil +
      8 * steps * walkWeight;
    const bodyPitch =
      10 * Math.sin(Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)) +
      6 * walkWeight +
      8 * launch;

    return {
      opacity: 1 - fade,
      transform: [
        { translateX: walkX },
        {
          translateY:
            introBob -
            6 * hop +
            2 * squash -
            5 * impact +
            4 * sink +
            walkY -
            8 * recoil -
            10 * fade -
            3 * launch,
        },
        {
          rotate: `${introTilt + 1.5 * impact - 2 * sink + walkTilt + 2 * recoil + 2 * fade - 1.5 * launch}deg`,
        },
        {
          scaleX:
            (1 +
              0.09 * impact -
              0.05 * sink +
              0.08 * recoil +
              0.035 * squash -
              0.08 * fade -
              0.04 * launch) *
            breathe,
        },
        {
          scaleY:
            (1 -
              0.1 * impact +
              0.04 * sink -
              0.06 * recoil -
              0.025 * squash -
              0.08 * fade -
              0.07 * launch) *
            breathe,
        },
        { perspective: 500 },
        { rotateY: `${bodyFlip}deg` },
        { rotateX: `${bodyPitch}deg` },
      ],
    };
  });

  const coinStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const weight = idleWeight.get();
    const introBob = -5 * Math.sin(Math.PI * float.get()) * weight;
    const introWobble = 8 * Math.sin(2 * Math.PI * float.get()) * weight;
    const introScale = 1 + 0.02 * Math.sin(Math.PI * float.get()) * weight;

    if (mode !== 'story') {
      return {
        opacity: 1 - p,
        transform: [
          { translateY: introBob },
          { rotate: `${introWobble}deg` },
          { scale: introScale },
        ],
      };
    }

    const drop = segment(p, 0, SPLASH_TIMELINE.dropEnd);
    const dropEase = drop * drop;
    const skyX = DROP_X + flightOffset.x;
    const skyY = DROP_Y + flightOffset.y;
    const sink = easeInOutSine(
      segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.absorbEnd)
    );
    const swallow = easeInOutSine(
      segment(p, SPLASH_TIMELINE.absorbEnd, SPLASH_TIMELINE.swallowEnd)
    );
    const pop = easeInOutSine(segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd));
    const popBounce = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd)
    );
    const flight = easeInOutSine(
      segment(p, SPLASH_TIMELINE.flightStart, SPLASH_TIMELINE.flightEnd)
    );
    const handoff = easeInOutSine(
      segment(p, SPLASH_TIMELINE.flightEnd, SPLASH_TIMELINE.coinHandoffEnd)
    );
    const impactSquash = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.impactEnd)
    );
    const base = (1 + 0.06 * Math.sin(Math.PI * drop)) * (1 + 0.12 * flight) * introScale;
    const size = 1 - 0.55 * sink - 0.1 * swallow + 0.65 * pop + 0.1 * popBounce;
    const dropFlip = 90 * Math.sin(Math.PI * segment(p, 0, SPLASH_TIMELINE.dropEnd));
    const chewFlip =
      180 * Math.sin(Math.PI * segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd));
    const flightFlip = 360 * flight;
    const spin3d = dropFlip + chewFlip + flightFlip;
    const pitch3d =
      18 * Math.sin(Math.PI * segment(p, 0, SPLASH_TIMELINE.dropEnd)) +
      30 * Math.sin(Math.PI * segment(p, SPLASH_TIMELINE.flightStart, SPLASH_TIMELINE.flightEnd));
    const arc = 26 * Math.sin(Math.PI * flight);

    return {
      opacity: (1 - sink) * (1 - swallow + pop) * (1 - handoff),
      transform: [
        { translateX: skyX + (DROP_X - skyX) * dropEase + flightOffset.x * flight },
        {
          translateY:
            skyY + (DROP_Y - skyY) * dropEase + introBob + flightOffset.y * flight - 6 * popBounce - arc,
        },
        { rotate: `${180 * dropEase + 60 * flight + introWobble}deg` },
        { scaleX: base * size * (1 + 0.18 * impactSquash) },
        { scaleY: base * size * (1 - 0.26 * impactSquash) },
        { perspective: 420 },
        { rotateY: `${spin3d}deg` },
        { rotateX: `${pitch3d}deg` },
      ],
    };
  });

  const impactStyle = useAnimatedStyle(() => {
    if (mode !== 'story') {
      return { opacity: 0 };
    }

    const p = progress.get();
    const impact = easeOutCubic(segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.impactEnd));
    const visible = p >= SPLASH_TIMELINE.dropEnd && p < SPLASH_TIMELINE.impactEnd;

    return {
      opacity: visible ? 0.85 * (1 - impact) : 0,
      transform: [{ scale: 0.45 + 1.25 * impact }],
    };
  });

  const popRingStyle = useAnimatedStyle(() => {
    if (mode !== 'story') return { opacity: 0 };
    const p = progress.get();
    const t = segment(p, SPLASH_TIMELINE.walkEnd, SPLASH_TIMELINE.popEnd);
    const visible = p >= SPLASH_TIMELINE.walkEnd && p < SPLASH_TIMELINE.popEnd;

    return {
      opacity: visible ? 0.6 * (1 - t) : 0,
      transform: [{ scale: 0.5 + 1.5 * t }],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.container}
    >
      <Animated.View style={[styles.body, bodyStyle]}>
        <Svg
          width={BODY.width}
          height={BODY.height}
          viewBox={`0 0 ${SPLASH_SVG_BODY.width} ${SPLASH_SVG_BODY.height}`}
          style={styles.image}
        >
          <Path d={SPLASH_BODY_PATH} fill="#FFFFFF" />
        </Svg>
        <SplashSlot progress={progress} />
        <SplashEye progress={progress} />
        <Animated.View style={[styles.impactRing, impactStyle]} />
        <Animated.View style={[styles.impactRing, popRingStyle]} />
      </Animated.View>

      <Animated.View style={[styles.coin, coinStyle]}>
        <Svg
          width={COIN.width}
          height={COIN.height}
          viewBox={`0 0 ${SPLASH_SVG_COIN.width} ${SPLASH_SVG_COIN.height}`}
          style={styles.image}
        >
          <Path d={SPLASH_COIN_PATH} fill="#FFFFFF" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
  },
  body: {
    position: 'absolute',
    left: BODY.left,
    top: BODY.top,
    width: BODY.width,
    height: BODY.height,
  },
  coin: {
    position: 'absolute',
    left: COIN.left,
    top: COIN.top,
    width: COIN.width,
    height: COIN.height,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  impactRing: {
    position: 'absolute',
    left: RING_LEFT,
    top: RING_TOP,
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1.5,
    borderColor: RING_COLOR,
  },
});
