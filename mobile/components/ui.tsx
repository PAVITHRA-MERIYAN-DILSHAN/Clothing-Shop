import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';

export function Chip({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  const s = useS(mk);
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn, disabled && { opacity: 0.4 }]}>
      <Text style={[s.chipText, on && { color: C.onInk }, disabled && { textDecorationLine: 'line-through' }]}>{label}</Text>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const s = useS(mk);
  return <View style={[s.panel, style]}>{children}</View>;
}

export function H({ children, style }: { children: React.ReactNode; style?: any }) {
  const s = useS(mk);
  return <Text style={[s.h, style]}>{children}</Text>;
}

export function Loader() {
  useS(mk);
  return <ActivityIndicator style={{ marginTop: 50 }} color={C.ink} />;
}

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  useS(mk);
  const full = Math.round(value);
  return (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Ionicons name={n <= full ? 'star' : 'star-outline'} size={size} color={C.warn} style={{ marginRight: 2 }} />;
        return onChange ? <Pressable key={n} onPress={() => onChange(n)} hitSlop={6}>{icon}</Pressable> : <View key={n}>{icon}</View>;
      })}
    </View>
  );
}

const mk = () => StyleSheet.create({
  chip: { paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, justifyContent: 'center', marginHorizontal: 4, marginBottom: 4 },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { color: C.ink, fontWeight: '600', fontSize: 13 },
  panel: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  h: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 20, marginBottom: 8 },
});
