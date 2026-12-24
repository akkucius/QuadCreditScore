import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BUREAUS, BUREAU_ORDER } from '../../bureaus/registry';
import { BureauGate } from '../../components/BureauGate';
import { BureauTabs } from '../../components/BureauTabs';
import { Screen } from '../../components/Screen';
import { ScoreGauge } from '../../components/ScoreGauge';
import { Card, SectionTitle, text } from '../../components/ui';
import { useCredit } from '../../state/CreditContext';
import { bandMeta } from '../../theme/theme';
import { bandFor } from '../../bureaus/mockProvider';

export default function Home() {
  const { identity, states, selected, setSelected } = useCredit();
  const first = identity?.fullName.split(' ')[0];

  return (
    <Screen>
      <View style={styles.pad}>
        <Text style={text.small}>Hello, {first}</Text>
        <Text style={text.h1}>Your credit score</Text>
      </View>

      <BureauTabs selected={selected} onSelect={setSelected} states={states} />

      <View style={styles.pad}>
        <BureauGate id={selected}>
          {(report) => (
            <Card style={{ alignItems: 'center', gap: 8 }}>
              <ScoreGauge score={report.score} />
              <Text style={text.small}>
                {BUREAUS[selected].name} · updated {new Date(report.fetchedAt).toLocaleDateString('en-IN')}
              </Text>
              <Text style={[text.small, styles.demo]}>Demo data</Text>
            </Card>
          )}
        </BureauGate>
      </View>

      <View style={[styles.pad, { gap: 8 }]}>
        <SectionTitle>All bureaus</SectionTitle>
        <Card style={{ padding: 0 }}>
          {BUREAU_ORDER.map((id, i) => {
            const r = states[id].report;
            const meta = r ? bandMeta[bandFor(r.score)] : null;
            return (
              <View key={id} style={[styles.row, i > 0 && styles.rowBorder]}>
                <View style={[styles.dot, { backgroundColor: BUREAUS[id].accent }]} />
                <Text style={[text.h2, { flex: 1, fontSize: 16 }]}>{BUREAUS[id].shortName}</Text>
                {r && meta ? (
                  <Text style={{ color: meta.color, fontWeight: '800', fontSize: 16 }}>{r.score}</Text>
                ) : (
                  <Text style={text.small}>{states[id].status === 'needs_verification' ? 'Not connected' : '—'}</Text>
                )}
              </View>
            );
          })}
        </Card>
        <Text style={text.small}>
          Each bureau scores differently, so small gaps between them are normal.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: '#E4E7EC' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  demo: { fontWeight: '700' },
});
