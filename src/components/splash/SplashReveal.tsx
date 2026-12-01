import React from 'react';
import {
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaskedView } from '@expo/ui/community/masked-view';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useInsets } from '@/components/ui/theme';
import { useSplashTransition } from '@/store/splashTransitionStore';
import { SplashPig, coinFlightOffset, type SplashPigMode } from './SplashPig';
import { SPLASH_TIMELINE } from './splashTiming';

const GRADIENT = ['#1e5ae6', '#1642af', '#0e2a78'] as const;
const COIN_IMAGE = require('../../../assets/images/logos-app/logo-splash-coin.png');
const AnimatedMaskedView = Animated.createAnimatedComponent(MaskedView);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const START_SCALE = 0.028;
const OVERSCAN = 24;

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function segment(value: number, start: number, end: number): number {
  'worklet';
  return clamp01((value - start) / (end - start));
}

function easeInOutSine(value: number): number {
  'worklet';
  return -(Math.cos(Math.PI * value) - 1) / 2;
}

function fmt(value: number): string {
  'worklet';
  return (Math.round(value * 10) / 10).toString();
}

interface SplashRevealProps {
  children: React.ReactNode;
  progress: SharedValue<number>;
  mode: SplashPigMode;
  intro: boolean;
  onPigReady: () => void;
}

export function SplashReveal({
  children,
  progress,
  mode,
  intro,
  onPigReady,
}: SplashRevealProps) {
  const { width, height } = useWindowDimensions();
  const insets = useInsets();
  const { isSplashHidden } = useSplashTransition();
  const story = mode === 'story' && Platform.OS !== 'web';
  const apertureSize = Math.max(width, height) * 2.4;
  const apertureLeft = width / 2 - apertureSize / 2;
  const apertureTop = insets.top + 24 - apertureSize / 2;
  const overlayWidth = width + OVERSCAN * 2;
  const overlayHeight = height + OVERSCAN * 2;
  const flightOffset = coinFlightOffset(width, height, insets.top);

  const maskProps = useAnimatedProps(() => {
    const t = easeInOutSine(
      segment(
        progress.get(),
        SPLASH_TIMELINE.apertureStart,
        SPLASH_TIMELINE.apertureEnd
      )
    );
    const radius = Math.max(0.1, (apertureSize / 2) * t);
    const cx = width / 2 + OVERSCAN;
    const cy = insets.top + 24 + OVERSCAN;
    const d =
      `M0 0H${fmt(overlayWidth)}V${fmt(overlayHeight)}H0Z ` +
      `M${fmt(cx - radius)} ${fmt(cy)}` +
      `a${fmt(radius)} ${fmt(radius)} 0 1 0 ${fmt(radius * 2)} 0` +
      `a${fmt(radius)} ${fmt(radius)} 0 1 0 ${fmt(-radius * 2)} 0Z`;

    return { d };
  });

  const overlayStyle = useAnimatedStyle(() => ({
    opacity:
      1 -
      easeInOutSine(
        segment(
          progress.get(),
          SPLASH_TIMELINE.apertureStart + 0.06,
          SPLASH_TIMELINE.apertureEnd
        )
      ),
  }));

  const discStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const t = easeInOutSine(
      segment(p, SPLASH_TIMELINE.apertureStart, SPLASH_TIMELINE.apertureEnd)
    );
    const fade =
      1 -
      easeInOutSine(
        segment(p, SPLASH_TIMELINE.discFadeStart, SPLASH_TIMELINE.discFadeEnd)
      );

    return {
      opacity: t > 0 ? fade : 0,
      transform: [{ scale: START_SCALE + (1 - START_SCALE) * t }],
    };
  });

  const discImageStyle = useAnimatedStyle(() => ({
    opacity:
      1 -
      easeInOutSine(
        segment(
          progress.get(),
          SPLASH_TIMELINE.flightEnd,
          SPLASH_TIMELINE.coinHandoffEnd
        )
      ),
  }));

  const veilStyle = useAnimatedStyle(() => ({
    opacity: story ? 1 : 1 - progress.get(),
  }));

  const flashStyle = useAnimatedStyle(() => {
    if (mode !== 'story') return { opacity: 0 };

    const p = progress.get();
    const flash = Math.sin(
      Math.PI * segment(p, SPLASH_TIMELINE.dropEnd, SPLASH_TIMELINE.impactEnd)
    );

    return { opacity: 0.1 * flash };
  });

  const pig = (
    <SplashPig
      progress={progress}
      mode={mode}
      idle={intro}
      flightOffset={flightOffset}
      onReady={onPigReady}
    />
  );

  if (!story) {
    return (
      <View style={styles.container} pointerEvents="box-none">
        {children}
        <View
          style={styles.overlay}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Animated.View style={[styles.background, veilStyle]}>
            <LinearGradient colors={[...GRADIENT]} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View style={[styles.flash, flashStyle]} />
          <View style={styles.pigWrap}>{pig}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container} pointerEvents="box-none">
      {children}

      {!isSplashHidden && (
        <View
          style={styles.overlay}
          pointerEvents="auto"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <AnimatedMaskedView
            style={[
              {
                position: 'absolute',
                left: -OVERSCAN,
                top: -OVERSCAN,
                width: overlayWidth,
                height: overlayHeight,
              },
              overlayStyle,
            ]}
            pointerEvents="none"
            maskElement={
              <View style={styles.maskRoot}>
                <Svg
                  width={overlayWidth}
                  height={overlayHeight}
                  viewBox={`0 0 ${overlayWidth} ${overlayHeight}`}
                >
                  <AnimatedPath
                    d={`M0 0H${fmt(overlayWidth)}V${fmt(overlayHeight)}H0Z`}
                    animatedProps={maskProps}
                    fill="#FFFFFF"
                    fillRule="evenodd"
                  />
                </Svg>
              </View>
            }
          >
            <LinearGradient colors={[...GRADIENT]} style={StyleSheet.absoluteFill} />
          </AnimatedMaskedView>

          <Animated.View
            style={[
              styles.disc,
              {
                left: apertureLeft,
                top: apertureTop,
                width: apertureSize,
                height: apertureSize,
                borderRadius: apertureSize / 2,
              },
              discStyle,
            ]}
            pointerEvents="none"
          >
            <Animated.Image
              source={COIN_IMAGE}
              resizeMode="contain"
              style={[styles.discImage, discImageStyle]}
              fadeDuration={0}
            />
          </Animated.View>

          <Animated.View style={[styles.flash, flashStyle]} pointerEvents="none" />
          <View style={styles.pigWrap} pointerEvents="none">
            {pig}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill },
  background: { ...StyleSheet.absoluteFill },
  flash: { ...StyleSheet.absoluteFill, backgroundColor: '#FFFFFF' },
  maskRoot: { ...StyleSheet.absoluteFill, backgroundColor: 'transparent' },
  disc: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  discImage: { width: '100%', height: '100%' },
  pigWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
