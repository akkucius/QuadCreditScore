import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, text } from '../components/ui';
import { useCredit } from '../state/CreditContext';
import { colors, radius, space } from '../theme/theme';

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const DOB_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function Onboarding() {
  const { setIdentity } = useCredit();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [pan, setPan] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (fullName.trim().length < 2) return setError('Enter your full name as on your PAN card.');
    if (!PAN_RE.test(pan)) return setError('PAN should look like ABCDE1234F.');
    if (!/^[6-9]\d{9}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number.');
    if (!DOB_RE.test(dob)) return setError('Enter your date of birth as YYYY-MM-DD.');
    setError(null);
    setIdentity({ fullName: fullName.trim(), pan, mobile, dateOfBirth: dob });
    router.replace('/');
  };

  const useDemo = () => {
    setFullName('Demo User');
    setPan('ABCDE1234F');
    setMobile('9876543210');
    setDob('1992-04-15');
    setError(null);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Text style={text.h1}>Welcome to QuadCreditScore</Text>
        <Text style={text.body}>
          See your credit picture from all four bureaus in one place. Free, with no ads for your score.
        </Text>

        <Card style={{ gap: 12 }}>
          <Field label="Full name" value={fullName} onChangeText={setFullName} autoCapitalize="words" />
          <Field
            label="PAN"
            value={pan}
            onChangeText={(v) => setPan(v.toUpperCase())}
            autoCapitalize="characters"
            maxLength={10}
          />
          <Field label="Mobile number" value={mobile} onChangeText={setMobile} keyboardType="number-pad" maxLength={10} />
          <Field label="Date of birth (YYYY-MM-DD)" value={dob} onChangeText={setDob} maxLength={10} />
          {error && <Text style={styles.error}>{error}</Text>}
          <Button title="Continue" onPress={submit} />
          <Button title="Use demo profile" variant="ghost" onPress={useDemo} />
        </Card>

        <View style={styles.note}>
          <Text style={text.small}>
            Demo build: scores shown are synthetic sample data. Your details stay on this device and are not sent
            anywhere. Use OTP 123456 when asked.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const { label, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.inkMute}
        autoCorrect={false}
        accessibilityLabel={label}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.lg, paddingTop: 72, gap: space.md },
  label: { fontSize: 13, fontWeight: '700', color: colors.inkSoft },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  error: { color: colors.bad, fontSize: 13, fontWeight: '600' },
  note: { paddingHorizontal: 4 },
});
