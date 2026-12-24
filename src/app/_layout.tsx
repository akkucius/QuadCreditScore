import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { CreditProvider } from '../state/CreditContext';
import { colors } from '../theme/theme';

export default function RootLayout() {
  return (
    <CreditProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" options={{ title: 'Home' }} />
        <Stack.Screen name="onboarding" options={{ presentation: 'modal', gestureEnabled: false }} />
        <Stack.Screen
          name="verify/[bureau]"
          options={{ presentation: 'modal', headerShown: true, title: 'Verify', headerTintColor: colors.brand }}
        />
      </Stack>
    </CreditProvider>
  );
}
