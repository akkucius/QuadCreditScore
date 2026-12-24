import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BUREAUS, BUREAU_ORDER } from '../bureaus/registry';
import { BureauId } from '../bureaus/types';
import { colors } from '../theme/theme';
import { BureauState } from '../state/CreditContext';

/**
 * Four equal-width tabs that always fit on screen (no horizontal scrolling),
 * with the score stacked under the bureau name so narrow phones don't clip.
 */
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
    <View style={styles.row} accessibilityRole="tablist">
      {BUREAU_ORDER.map((id) => {
        const b = BUREAUS[id];
        const active = id === selected;
        const score = states[id].report?.score;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={score != null ? `${b.shortName}, score ${score}` : b.shortName}
            onPress={() => onSelect(id)}
            style={[styles.tab, active && { backgroundColor: b.accent, borderColor: b.accent }]}
          >
            <View style={styles.nameRow}>
              <View style={[styles.dot, { backgroundColor: active ? '#fff' : b.accent }]} />
              <Text numberOfLines={1} style={[styles.label, active && { color: '#fff' }]}>
                {b.shortName}
              </Text>
            </View>
            <Text style={[styles.score, active && { color: '#fff' }]}>{score ?? '—'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 16 },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 12, fontWeight: '700', color: colors.ink, flexShrink: 1 },
  score: { fontSize: 13, fontWeight: '600', color: colors.inkSoft },
});
