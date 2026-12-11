import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';

export default function Input({ label, ...p }: TextInputProps & { label?: string }) {
  const s = useS(mk);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={C.muted} {...p} style={[s.input, p.multiline && { height: 90, textAlignVertical: 'top', paddingTop: 12 }, p.style]} />
    </View>
  );
}

const mk = () => StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: C.ink, marginBottom: 6 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, height: 48, paddingHorizontal: 14, fontSize: 15, color: C.ink },
});
