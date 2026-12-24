import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import type { ColorValue } from 'react-native';
import { BUREAU_ORDER } from '../../bureaus/registry';
import { useCredit } from '../../state/CreditContext';
import { colors } from '../../theme/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={icon} size={size} color={color as string} />,
});

export default function TabsLayout() {
  const { identity, states, load } = useCredit();

  // Kick off every bureau once the user has entered their details.
  useEffect(() => {
    if (!identity) return;
    BUREAU_ORDER.forEach((id) => {
      if (states[id].status === 'idle') void load(id);
    });
  }, [identity, states, load]);

  if (!identity) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMute,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'speedometer-outline')} />
      <Tabs.Screen name="accounts" options={tab('Accounts', 'card-outline')} />
      <Tabs.Screen name="insights" options={tab('Insights', 'bulb-outline')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings-outline')} />
    </Tabs>
  );
}
