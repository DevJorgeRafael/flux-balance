import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { useReduceMotion } from '@/components/ui/theme';
import { useSplashTransitionStore } from '@/store/splashTransitionStore';
import { SplashReveal } from './SplashReveal';
import type { SplashPigMode } from './SplashPig';
import {
  HOME_REVEAL_DELAY_MS,
  NATIVE_HANDOFF_MS,
  SPLASH_INTRO_MS,
  SPLASH_REDUCED_EXIT_MS,
  SPLASH_STORY_DURATION_MS,
} from './splashTiming';

const LOGO_READY_TIMEOUT_MS = 16;
const SPLASH_HOLD_PROGRESS = 0.75;

// La caída de la moneda corre una sola vez por sesión JS. En desarrollo,
// Expo Go/Fast Refresh remontan este árbol sin recargar el JS y cada
// remontaje volvía a tirar la moneda; con la bandera, los remontajes tras
// el primer arranque saltan directo al tramo retenido y salen sin repetir
// la historia. En frío (sesión JS nueva) la bandera arranca en false y la
// historia corre completa, igual que en el APK.
let hasPlayedSplash = false;

type Phase = 'hold' | 'exit' | 'done';

interface SplashTransitionProps {
  children: React.ReactNode;
  startupReady: boolean;
}

export function SplashTransition({ children, startupReady }: SplashTransitionProps) {
  const reduceMotion = useReduceMotion();
  const [phase, setPhase] = useState<Phase>('hold');
  const [exitMode, setExitMode] = useState<SplashPigMode>('story');
  const [laidOut, setLaidOut] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [nativeHidden, setNativeHidden] = useState(false);
  const [handoffReady, setHandoffReady] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [animationHeld, setAnimationHeld] = useState(false);
  const hideRequested = useRef(false);
  const progress = useSharedValue(0);
  const isRevealing = phase !== 'hold';
  const isSplashHidden = phase === 'done';
  const revealDelay = isRevealing && exitMode === 'story' ? HOME_REVEAL_DELAY_MS : 0;
  const pigMode: SplashPigMode = phase === 'exit' ? exitMode : 'story';
  const intro = false;

  useEffect(() => {
    useSplashTransitionStore.getState().setState({
      isRevealing,
      isSplashHidden,
      revealDelay,
      hasRevealStarted: phase !== 'hold',
    });
  }, [isRevealing, isSplashHidden, revealDelay, phase]);

  const holdAnimation = useCallback(() => {
    setAnimationHeld(true);
  }, []);

  const finishAnimation = useCallback(() => {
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
    if (!handoffReady || phase !== 'hold' || reduceMotion) return;

    const timer = setTimeout(() => setIntroReady(true), SPLASH_INTRO_MS);
    return () => clearTimeout(timer);
  }, [handoffReady, phase, reduceMotion]);

  useEffect(() => {
    if (
      !handoffReady ||
      phase !== 'hold' ||
      (!introReady && !reduceMotion)
    ) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const mode: SplashPigMode = reduceMotion ? 'reduced' : 'story';
      const duration =
        mode === 'story' ? SPLASH_STORY_DURATION_MS : SPLASH_REDUCED_EXIT_MS;

      // Remontaje posterior al primer arranque de la sesión (típico de
      // Fast Refresh en Expo Go): no repetir la caída, entrar ya retenido
      // en el 75 % a esperar el arranque como haría la historia original.
      if (hasPlayedSplash) {
        setExitMode(mode);
        setPhase('exit');
        progress.set(SPLASH_HOLD_PROGRESS);
        holdAnimation();
        return;
      }
      hasPlayedSplash = true;

      setExitMode(mode);
      setPhase('exit');
      progress.set(
        withTiming(
          SPLASH_HOLD_PROGRESS,
          { duration: duration * SPLASH_HOLD_PROGRESS, easing: Easing.linear },
          (finished) => {
            if (finished) scheduleOnRN(holdAnimation);
          }
        )
      );
    });

    return () => cancelAnimationFrame(frame);
  }, [
    handoffReady,
    holdAnimation,
    introReady,
    phase,
    progress,
    reduceMotion,
  ]);

  useEffect(() => {
    if (!animationHeld || !startupReady || phase !== 'exit') return;

    const duration =
      exitMode === 'story'
        ? SPLASH_STORY_DURATION_MS * (1 - SPLASH_HOLD_PROGRESS)
        : SPLASH_REDUCED_EXIT_MS * (1 - SPLASH_HOLD_PROGRESS);

    progress.set(
      withTiming(1, { duration, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(finishAnimation);
      })
    );
  }, [animationHeld, exitMode, finishAnimation, phase, progress, startupReady]);

  return (
    <View
      style={styles.reveal}
      pointerEvents={phase === 'done' ? 'box-none' : 'auto'}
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
