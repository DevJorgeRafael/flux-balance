import React, { useCallback, useEffect } from 'react';
import { AppState, Modal, Platform, type AppStateStatus } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { IS_DEVELOPMENT_MODE } from '@/core/constants/environment';
import { requestUnlock } from '@/core/security/lockService';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useDashboardStore } from '@/store/dashboardStore';
import { useLockStore } from '@/store/lockStore';
import { useSplashTransition } from '@/store/splashTransitionStore';
import { UnlockScreen } from './UnlockScreen';

const SCREEN_CAPTURE_KEY = 'flux-balance-lock';

interface AppLockGateProps {
  children: React.ReactNode;
  startupReady: boolean;
}

export function AppLockGate({ children, startupReady }: AppLockGateProps) {
  const enabled = useLockStore((state) => state.enabled);
  const captureProtection = useLockStore((state) => state.captureProtection);
  const phase = useLockStore((state) => state.phase);
  const isAuthenticating = useLockStore((state) => state.isAuthenticating);
  const error = useLockStore((state) => state.error);
  const lock = useLockStore((state) => state.lock);
  const unlock = useLockStore((state) => state.unlock);
  const beginAuthenticating = useLockStore((state) => state.beginAuthenticating);
  const fail = useLockStore((state) => state.fail);
  const { hasRevealStarted } = useSplashTransition();
  const { t } = useTranslation();

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') return;

        const dashboard = useDashboardStore.getState();
        dashboard.closeTransactionModal();
        dashboard.closeAccountModal();
        lock();
      }
    );

    return () => subscription.remove();
  }, [lock]);

  useEffect(() => {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;

    if (IS_DEVELOPMENT_MODE || !captureProtection) {
      void ScreenCapture.allowScreenCaptureAsync(SCREEN_CAPTURE_KEY);
    } else {
      void ScreenCapture.preventScreenCaptureAsync(SCREEN_CAPTURE_KEY);
    }
  }, [captureProtection]);

  const handleUnlock = useCallback(() => {
    if (useLockStore.getState().isAuthenticating) return;

    beginAuthenticating();
    void requestUnlock(t('unlockPrompt'), t('cancel')).then((result) => {
      if (result.ok) {
        unlock();
      } else {
        fail(result.error);
      }
    });
  }, [beginAuthenticating, fail, t, unlock]);

  const showUnlock = startupReady && enabled && phase === 'locked' && hasRevealStarted;

  return (
    <>
      {children}
      <Modal visible={showUnlock} animationType="none" onRequestClose={() => {}}>
        <UnlockScreen
          error={error}
          isAuthenticating={isAuthenticating}
          onUnlock={handleUnlock}
        />
      </Modal>
    </>
  );
}
