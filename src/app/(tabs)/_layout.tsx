import React from 'react';
import { Easing } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { AppTabBar } from '@/components/navigation/AppTabBar';
import { duration, useReduceMotion } from '@/components/ui/theme';
import { useTranslation } from '@/core/i18n/useTranslation';
import { AnticipationNotificationsProvider } from '@/context/AnticipationNotificationsProvider';

const TAB_TRANSITION_SPEC = {
  animation: 'timing',
  config: {
    duration: duration.fast,
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  },
} as const;

export default function TabsLayout() {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();

  return (
    <AnticipationNotificationsProvider>
      <Tabs
        tabBar={(props) => <AppTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          animation: reduceMotion ? 'none' : 'fade',
          transitionSpec: TAB_TRANSITION_SPEC,
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('home') }} />
        <Tabs.Screen name="accounts" options={{ title: t('accountsTab') }} />
        <Tabs.Screen name="stats" options={{ title: t('stats') }} />
        <Tabs.Screen name="settings" options={{ title: t('settings') }} />
      </Tabs>
    </AnticipationNotificationsProvider>
  );
}
