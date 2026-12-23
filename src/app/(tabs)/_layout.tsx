import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { AppTabBar } from '@/components/navigation/AppTabBar';
import { useTranslation } from '@/core/i18n/useTranslation';
import { AnticipationNotificationsProvider } from '@/context/AnticipationNotificationsProvider';

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <AnticipationNotificationsProvider>
      <Tabs
        tabBar={(props) => <AppTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          lazy: false,
          tabBarHideOnKeyboard: true,
          animation: 'none',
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
