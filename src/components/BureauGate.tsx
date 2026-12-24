import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BUREAUS } from '../bureaus/registry';
import { BureauId, BureauReport } from '../bureaus/types';
import { useCredit } from '../state/CreditContext';
import { colors } from '../theme/theme';
import { Button, Card, text } from './ui';

/** Renders the right UI for a bureau's state; calls `children` only with a ready report. */
export function BureauGate({
  id,
  children,
}: {
  id: BureauId;
  children: (report: BureauReport) => React.ReactNode;
}) {
  const { states, load } = useCredit();
  const router = useRouter();
  const s = states[id];
  const b = BUREAUS[id];

  if (s.status === 'ready' && s.report) return <>{children(s.report)}</>;

  if (s.status === 'idle' || s.status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={b.accent} />
        <Text style={[text.small, { marginTop: 8 }]}>Loading your {b.shortName} report…</Text>
      </View>
    );
  }

  if (s.status === 'needs_verification') {
    return (
      <Card style={{ gap: 12 }}>
        <Text style={text.h2}>Connect {b.name}</Text>
        <Text style={text.body}>
          We need your one-time consent and a quick OTP check before we can show your {b.shortName} report. You can
          withdraw consent at any time in Settings.
        </Text>
        <Button title={`Verify with ${b.shortName}`} onPress={() => router.push(`/verify/${id}`)} />
      </Card>
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Text style={text.h2}>Couldn&apos;t load {b.shortName}</Text>
      <Text style={text.body}>{s.message ?? 'Please try again in a moment.'}</Text>
      <Button title="Try again" variant="ghost" onPress={() => load(id)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  center: { padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
