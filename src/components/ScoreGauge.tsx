import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { bandFor } from '../bureaus/mockProvider';
import { bandMeta, colors } from '../theme/theme';

interface Props {
  score: number;
  min?: number;
  max?: number;
  size?: number;
}

/** Semicircle score meter, drawn from our own SVG (no third-party artwork). */
export function ScoreGauge({ score, min = 300, max = 900, size = 260 }: Props) {
  const stroke = 18;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const pct = Math.min(1, Math.max(0, (score - min) / (max - min)));
  const meta = bandMeta[bandFor(score)];

  const point = (t: number) => {
    const a = Math.PI * (1 - t); // 0 -> left, 1 -> right
    return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
  };
  const start = point(0);
  const end = point(1);
  const prog = point(pct);
  const track = `M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`;
  const fill = `M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${prog.x} ${prog.y}`;

  return (
    <View style={{ width: size, height: size / 2 + 36, alignItems: 'center' }}>
      <Svg width={size} height={size / 2 + stroke}>
        <Path d={track} stroke={colors.line} strokeWidth={stroke} strokeLinecap="round" fill="none" />
        {pct > 0 && <Path d={fill} stroke={meta.color} strokeWidth={stroke} strokeLinecap="round" fill="none" />}
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.score, { color: colors.ink }]} accessibilityLabel={`Credit score ${score}`}>
          {score}
        </Text>
        <View style={[styles.pill, { backgroundColor: meta.soft }]}>
          <Text style={[styles.pillText, { color: meta.color }]}>{meta.label}</Text>
        </View>
      </View>
      <View style={styles.scale}>
        <Text style={styles.scaleText}>{min}</Text>
        <Text style={styles.scaleText}>{max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 54, alignItems: 'center' },
  score: { fontSize: 56, fontWeight: '800', letterSpacing: -1 },
  pill: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 13, fontWeight: '700' },
  scale: { position: 'absolute', bottom: 0, left: 8, right: 8, flexDirection: 'row', justifyContent: 'space-between' },
  scaleText: { fontSize: 12, color: colors.inkMute },
});
