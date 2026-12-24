import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BUREAUS, BUREAU_ORDER, getProvider } from '../../bureaus/registry';
import { Screen } from '../../components/Screen';
import { Button, Card, Chip, SectionTitle, text } from '../../components/ui';
import { useCredit } from '../../state/CreditContext';
import { colors } from '../../theme/theme';

export default function Settings() {
  const { identity, setIdentity, states, revoke } = useCredit();
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.pad}>
        <Text style={text.h1}>Settings</Text>
      </View>

      <View style={[styles.pad, { gap: 12 }]}>
        <SectionTitle>Your details</SectionTitle>
        <Card style={{ gap: 4 }}>
          <Text style={text.h2}>{identity?.fullName}</Text>
          <Text style={text.body}>PAN {identity ? `${identity.pan.slice(0, 2)}•••••${identity.pan.slice(-2)}` : ''}</Text>
          <Text style={text.body}>Mobile {identity ? `••••••${identity.mobile.slice(-4)}` : ''}</Text>
        </Card>

        <SectionTitle>Bureau connections</SectionTitle>
        {BUREAU_ORDER.map((id) => {
          const connected = states[id].status === 'ready';
          const live = getProvider(id).isLive;
          return (
            <Card key={id} style={{ gap: 10 }}>
              <View style={styles.between}>
                <Text style={text.h2}>{BUREAUS[id].name}</Text>
                <Chip
                  label={live ? 'Live' : 'Demo data'}
                  color={live ? colors.good : colors.warn}
                  soft={live ? colors.goodSoft : colors.warnSoft}
                />
              </View>
              {connected ? (
                <Button title="Withdraw consent" variant="danger" onPress={() => revoke(id)} />
              ) : (
                <Button title="Connect" variant="ghost" onPress={() => router.push(`/verify/${id}`)} />
              )}
            </Card>
          );
        })}

        <SectionTitle>Privacy</SectionTitle>
        <Card style={{ gap: 12 }}>
          <Text style={text.body}>
            Reports are held in memory only and cleared when you close the app. Withdrawing consent removes the
            bureau&apos;s data immediately.
          </Text>
          <Button
            title="Erase my details"
            variant="danger"
            onPress={() => {
              BUREAU_ORDER.forEach((id) => void getProvider(id).revokeConsent());
              setIdentity(null);
            }}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
