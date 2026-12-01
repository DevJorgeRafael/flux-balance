import React from 'react';
import {
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaskedView } from '@expo/ui/community/masked-view';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useInsets } from '@/components/ui/theme';
import { SplashPig, coinFlightOffset, type SplashPigMode } from './SplashPig';
import { SPLASH_TIMELINE } from './splashTiming';

const GRADIENT = ['#1e5ae6', '#1642af', '#0e2a78'] as const;
const COIN_IMAGE = require('../../../assets/images/logos-app/logo-splash-coin.png');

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
  const story = mode === 'story' && Platform.OS !== 'web';
  const apertureSize = Math.max(width, height) * 2.4;
  const apertureLeft = width / 2 - apertureSize / 2;
  const apertureTop = insets.top + 24 - apertureSize / 2;
  const flightOffset = coinFlightOffset(width, height, insets.top);

  const apertureStyle = useAnimatedStyle(() => {
    const t = easeInOutSine(
      segment(
        progress.get(),
        SPLASH_TIMELINE.apertureStart,
        SPLASH_TIMELINE.apertureEnd
      )
    );

    return {
      opacity: t > 0 ? 1 : 0,
      transform: [{ scale: 0.028 + 0.972 * t }],
    };
  });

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
      transform: [{ scale: 0.028 + 0.972 * t }],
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
      <View style={styles.container}>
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
    <View style={styles.container}>
      <View style={styles.background} pointerEvents="none">
        <LinearGradient colors={[...GRADIENT]} style={StyleSheet.absoluteFill} />
      </View>

      <MaskedView
        style={StyleSheet.absoluteFill}
        maskElement={
          <View style={styles.maskRoot}>
            <Animated.View
              style={[
                styles.aperture,
                {
                  left: apertureLeft,
                  top: apertureTop,
                  width: apertureSize,
                  height: apertureSize,
                  borderRadius: apertureSize / 2,
                },
                apertureStyle,
              ]}
            />
          </View>
        }
      >
        {children}
      </MaskedView>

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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  background: { ...StyleSheet.absoluteFill },
  flash: { ...StyleSheet.absoluteFill, backgroundColor: '#FFFFFF' },
  maskRoot: { ...StyleSheet.absoluteFill, backgroundColor: 'transparent' },
  aperture: { position: 'absolute', backgroundColor: '#FFFFFF' },
  disc: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  discImage: { width: '100%', height: '100%' },
  pigWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
