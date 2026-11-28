import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { useReduceMotion } from '@/components/ui/theme';
import { useDashboard } from '@/context/DashboardContext';
import { useSplashTransitionStore } from '@/store/splashTransitionStore';
import { SplashReveal } from './SplashReveal';
import type { SplashPigMode } from './SplashPig';
import {
  HOME_REVEAL_DELAY_MS,
  NATIVE_HANDOFF_MS,
  SPLASH_FADE_DURATION_MS,
  SPLASH_INTRO_MS,
  SPLASH_REDUCED_EXIT_MS,
  SPLASH_STORY_DURATION_MS,
} from './splashTiming';

const LOGO_READY_TIMEOUT_MS = 75;
const MAX_HOLD_MS = 2500;

type Phase = 'hold' | 'exit' | 'done';

interface SplashTransitionProps {
  children: React.ReactNode;
  startupReady: boolean;
}

export function SplashTransition({ children, startupReady }: SplashTransitionProps) {
  const { isLoading } = useDashboard();
  const reduceMotion = useReduceMotion();
  const [phase, setPhase] = useState<Phase>('hold');
  const [exitMode, setExitMode] = useState<SplashPigMode>('story');
  const [laidOut, setLaidOut] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [nativeHidden, setNativeHidden] = useState(false);
  const [handoffReady, setHandoffReady] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [forceReveal, setForceReveal] = useState(false);
  const hideRequested = useRef(false);
  const progress = useSharedValue(0);
  const isRevealing = phase !== 'hold';
  const isSplashHidden = phase === 'done';
  const revealDelay = isRevealing && exitMode === 'story' ? HOME_REVEAL_DELAY_MS : 0;
  const pigMode: SplashPigMode = phase === 'exit' ? exitMode : 'story';
  const intro = phase === 'hold' && laidOut && !forceReveal && !reduceMotion;

  useEffect(() => {
    useSplashTransitionStore.getState().setState({
      isRevealing,
      isSplashHidden,
      revealDelay,
      hasRevealStarted: phase !== 'hold',
    });
  }, [isRevealing, isSplashHidden, revealDelay, phase]);

  const finish = useCallback(() => {
    setPhase('done');
  }, []);

  const handlePigReady = useCallback(() => {
    setLogoLoaded(true);
  }, []);

  useEffect(() => {
    if (!laidOut || logoLoaded || phase !== 'hold') return;

    const timer = setTimeout(() => setLogoLoaded(true), LOGO_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [laidOut, logoLoaded, phase]);

  useEffect(() => {
    if (!laidOut || !logoLoaded || hideRequested.current) return;

    const frame = requestAnimationFrame(() => {
      if (hideRequested.current) return;
      hideRequested.current = true;
      SplashScreen.hide();
      setNativeHidden(true);
    });

    return () => cancelAnimationFrame(frame);
  }, [laidOut, logoLoaded]);

  useEffect(() => {
    if (!nativeHidden) return;

    const timer = setTimeout(() => setHandoffReady(true), NATIVE_HANDOFF_MS);
    return () => clearTimeout(timer);
  }, [nativeHidden]);

  useEffect(() => {
    if (!nativeHidden || phase !== 'hold') return;

    const timer = setTimeout(() => setForceReveal(true), MAX_HOLD_MS);
    return () => clearTimeout(timer);
  }, [nativeHidden, phase]);

  useEffect(() => {
    if (!handoffReady || phase !== 'hold' || reduceMotion) return;

    const timer = setTimeout(() => setIntroReady(true), SPLASH_INTRO_MS);
    return () => clearTimeout(timer);
  }, [handoffReady, phase, reduceMotion]);

  useEffect(() => {
    if (
      !handoffReady ||
      phase !== 'hold' ||
      (!introReady && !forceReveal && !reduceMotion) ||
      ((isLoading || !startupReady) && !forceReveal)
    ) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const mode: SplashPigMode = reduceMotion
        ? 'reduced'
        : forceReveal
          ? 'fade'
          : 'story';
      const duration =
        mode === 'story'
          ? SPLASH_STORY_DURATION_MS
          : mode === 'fade'
            ? SPLASH_FADE_DURATION_MS
            : SPLASH_REDUCED_EXIT_MS;

      setExitMode(mode);
      setPhase('exit');
      progress.set(
        withTiming(1, { duration, easing: Easing.linear }, (finished) => {
          if (finished) scheduleOnRN(finish);
        })
      );
    });

    return () => cancelAnimationFrame(frame);
  }, [
    finish,
    forceReveal,
    handoffReady,
    introReady,
    isLoading,
    phase,
    progress,
    reduceMotion,
    startupReady,
  ]);

  return (
    <View
      style={styles.reveal}
      pointerEvents={phase === 'done' ? 'none' : 'auto'}
      onLayout={() => setLaidOut(true)}
    >
      <SplashReveal
        progress={progress}
        mode={pigMode}
        intro={intro}
        onPigReady={handlePigReady}
      >
        {children}
      </SplashReveal>
    </View>
  );
}

const styles = StyleSheet.create({
  reveal: {
    flex: 1,
    zIndex: 999,
    elevation: 999,
  },
});
