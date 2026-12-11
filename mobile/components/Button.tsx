import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';

interface Props {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger'; style?: ViewStyle;
}

export default function Button({ title, onPress, loading, disabled, variant = 'primary', style }: Props) {
  const s = useS(mk);
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.base, variant === 'outline' && s.outline, variant === 'danger' && s.danger, off && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? <ActivityIndicator color={variant === 'outline' ? C.ink : C.onInk} /> : (
        <Text style={[s.text, variant === 'outline' && { color: C.ink }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const mk = () => StyleSheet.create({
  base: { backgroundColor: C.ink, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.ink },
  danger: { backgroundColor: C.sale },
  text: { color: C.onInk, fontSize: 16, fontWeight: '700' },
});
