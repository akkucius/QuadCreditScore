import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { colors, radius, space } from '../theme/theme';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
}) {
  const bg = variant === 'primary' ? colors.brand : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.bad : colors.brand;
  const border = variant === 'primary' ? colors.brand : variant === 'danger' ? colors.bad : colors.line;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, color, soft }: { label: string; color: string; soft: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: soft }]}>
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

export const text: Record<'h1' | 'h2' | 'body' | 'small', TextStyle> = {
  h1: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, color: colors.inkSoft, lineHeight: 22 },
  small: { fontSize: 13, color: colors.inkMute },
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.inkMute, letterSpacing: 0.8, textTransform: 'uppercase' },
  button: { paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, fontWeight: '700' },
  barTrack: { height: 8, borderRadius: 999, backgroundColor: colors.line, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 999 },
});
