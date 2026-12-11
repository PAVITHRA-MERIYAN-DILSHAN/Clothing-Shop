import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';
import { useT } from '../lib/i18n';
import { OrderEvent } from '../lib/types';

export default function Timeline({ events }: { events: OrderEvent[] }) {
  const s = useS(mk);
  const t = useT();
  return (
    <View>
      {events.map((e, i) => (
        <View key={i} style={s.row}>
          <View style={{ alignItems: 'center', width: 18 }}>
            <View style={[s.dot, i === events.length - 1 && { backgroundColor: C.accent }]} />
            {i < events.length - 1 && <View style={s.line} />}
          </View>
          <View style={{ flex: 1, paddingBottom: 14 }}>
            <Text style={{ color: C.ink, fontWeight: '700' }}>{t('ev_' + e.code)}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>{new Date(e.created_at).toLocaleString()}</Text>
            {e.note ? <Text style={{ color: C.muted, fontSize: 12 }}>{e.note}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const mk = () => StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.muted, marginTop: 3 },
  line: { flex: 1, width: 2, backgroundColor: C.line, marginTop: 2 },
});
