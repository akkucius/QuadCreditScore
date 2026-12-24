import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { ScoreHistoryPoint, CreditFactor } from '../../bureaus/types';
import { BureauGate } from '../../components/BureauGate';
import { BureauTabs } from '../../components/BureauTabs';
import { Screen } from '../../components/Screen';
import { Card, Chip, ProgressBar, SectionTitle, text } from '../../components/ui';
import { useCredit } from '../../state/CreditContext';
import { colors } from '../../theme/theme';

const GRADE = {
  good: { label: 'Good', color: colors.good, soft: colors.goodSoft },
  average: { label: 'Average', color: colors.warn, soft: colors.warnSoft },
  poor: { label: 'Needs work', color: colors.bad, soft: colors.badSoft },
} as const;

const IMPACT = { high: 'High impact', medium: 'Medium impact', low: 'Low impact' } as const;

export default function Insights() {
  const { states, selected, setSelected } = useCredit();
  return (
    <Screen>
      <View style={styles.pad}>
        <Text style={text.h1}>Insights</Text>
      </View>
      <BureauTabs selected={selected} onSelect={setSelected} states={states} />
      <View style={[styles.pad, { gap: 12 }]}>
        <BureauGate id={selected}>
          {(report) => (
            <>
              <SectionTitle>Last 12 months</SectionTitle>
              <Card>
                <Sparkline points={report.history} />
              </Card>

              <SectionTitle>What shapes your score</SectionTitle>
              {report.factors.map((f) => (
                <FactorCard key={f.id} factor={f} />
              ))}
            </>
          )}
        </BureauGate>
      </View>
    </Screen>
  );
}

function FactorCard({ factor }: { factor: CreditFactor }) {
  const g = GRADE[factor.grade];
  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.between}>
        <Text style={text.h2}>{factor.label}</Text>
        <Chip label={g.label} color={g.color} soft={g.soft} />
      </View>
      <ProgressBar value={factor.value} color={g.color} />
      <Text style={text.body}>{factor.summary}</Text>
      <Text style={text.small}>{IMPACT[factor.impact]}</Text>
    </Card>
  );
}

function Sparkline({ points }: { points: ScoreHistoryPoint[] }) {
  const w = 300;
  const h = 90;
  const pad = 8;
  const scores = points.map((p) => p.score);
  const lo = Math.min(...scores) - 5;
  const hi = Math.max(...scores) + 5;
  const xy = points.map((p, i) => {
    const x = pad + (i / (points.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (p.score - lo) / (hi - lo)) * (h - pad * 2);
    return { x, y };
  });
  const last = xy[xy.length - 1];
  const change = scores[scores.length - 1] - scores[0];
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Polyline
          points={xy.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={colors.brand}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle cx={last.x} cy={last.y} r={5} fill={colors.brand} />
      </Svg>
      <Text style={text.small}>
        {change >= 0 ? '▲' : '▼'} {Math.abs(change)} points over the year
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
