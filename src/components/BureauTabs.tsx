import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BUREAUS, BUREAU_ORDER } from '../bureaus/registry';
import { BureauId } from '../bureaus/types';
import { colors } from '../theme/theme';
import { BureauState } from '../state/CreditContext';

export function BureauTabs({
  selected,
  onSelect,
  states,
}: {
  selected: BureauId;
  onSelect: (id: BureauId) => void;
  states: Record<BureauId, BureauState>;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {BUREAU_ORDER.map((id) => {
        const b = BUREAUS[id];
        const active = id === selected;
        const score = states[id].report?.score;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(id)}
            style={[styles.tab, active && { backgroundColor: b.accent, borderColor: b.accent }]}
          >
            <View style={[styles.dot, { backgroundColor: active ? '#fff' : b.accent }]} />
            <Text style={[styles.label, active && { color: '#fff' }]}>{b.shortName}</Text>
            {score != null && <Text style={[styles.score, active && { color: '#fff' }]}>{score}</Text>}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  score: { fontSize: 14, fontWeight: '600', color: colors.inkSoft },
});
