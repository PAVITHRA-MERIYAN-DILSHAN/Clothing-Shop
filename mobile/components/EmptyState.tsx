import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';
import Button from './Button';

interface Props { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; action?: string; onAction?: () => void; }

export default function EmptyState({ icon, title, text, action, onAction }: Props) {
  const s = useS(mk);
  return (
    <View style={s.wrap}>
      <Ionicons name={icon} size={52} color={C.muted} />
      <Text style={s.title}>{title}</Text>
      {text ? <Text style={s.text}>{text}</Text> : null}
      {action && onAction ? <Button title={action} onPress={onAction} style={{ marginTop: 18, minWidth: 180 }} /> : null}
    </View>
  );
}

const mk = () => StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', padding: 40, flex: 1 },
  title: { fontSize: 18, fontWeight: '700', color: C.ink, marginTop: 14, textAlign: 'center' },
  text: { fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 6 },
});
