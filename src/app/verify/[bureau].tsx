import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { BUREAUS } from '../../bureaus/registry';
import { BureauError, BureauId } from '../../bureaus/types';
import { Button, Card, text } from '../../components/ui';
import { useCredit } from '../../state/CreditContext';
import { colors, radius } from '../../theme/theme';

export default function Verify() {
  const { bureau } = useLocalSearchParams<{ bureau: BureauId }>();
  const router = useRouter();
  const { identity, startVerification, confirmVerification } = useCredit();
  const info = BUREAUS[bureau as BureauId];

  const [challenge, setChallenge] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!identity) router.replace('/onboarding');
  }, [identity, router]);

  if (!info) return null;

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      setChallenge(await startVerification(info.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      await confirmVerification(info.id, challenge, otp);
      router.back();
    } catch (e) {
      setError(e instanceof BureauError ? e.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={text.h1}>{info.name}</Text>

      {!challenge ? (
        <Card style={{ gap: 14 }}>
          <Text style={text.body}>
            With your consent, QuadCreditScore will fetch your credit report from {info.name} to show it to you. We use it
            only to display your own report, and keep it for at most 6 months unless you renew. You can withdraw
            consent any time in Settings.
          </Text>
          <View style={styles.consentRow}>
            <Switch value={consent} onValueChange={setConsent} accessibilityLabel="I consent" />
            <Text style={[text.body, { flex: 1 }]}>I consent to {info.shortName} sharing my credit report with me.</Text>
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          <Button title="Send OTP" onPress={send} disabled={!consent || busy} />
        </Card>
      ) : (
        <Card style={{ gap: 14 }}>
          <Text style={text.body}>Enter the 6-digit code sent to your mobile ending {identity?.mobile.slice(-4)}.</Text>
          <TextInput
            style={styles.otp}
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="••••••"
            placeholderTextColor={colors.inkMute}
            accessibilityLabel="One-time password"
          />
          {error && <Text style={styles.error}>{error}</Text>}
          <Button title="Verify and view report" onPress={confirm} disabled={otp.length !== 6 || busy} />
          <Text style={text.small}>Demo build: use code 123456.</Text>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 16 },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  otp: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    padding: 14,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  error: { color: colors.bad, fontSize: 13, fontWeight: '600' },
});
