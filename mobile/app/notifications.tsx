import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import EmptyState from '../components/EmptyState';
import { Loader } from '../components/ui';
import { api } from '../lib/api';
import { Notification } from '../lib/types';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';
import { C } from '../constants/theme';

export default function Notifications() {
  const s = useS(mk);
  const t = useT();
  const nav = useNavigation();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => api.get('/notifications').then((r) => setItems(r.data)).catch(() => {}).finally(() => setLoading(false));
  useFocusEffect(useCallback(() => { load(); }, []));

  const readAll = async () => { await api.put('/notifications/read-all').catch(() => {}); setItems((l) => l.map((x) => ({ ...x, is_read: 1 }))); };

  React.useEffect(() => {
    nav.setOptions({ headerRight: () => items.some((x) => !x.is_read) ? <Pressable onPress={readAll}><Text style={{ color: C.accent, fontWeight: '700' }}>{t('mark_all')}</Text></Pressable> : null });
  }, [items]);

  const open = async (n: Notification) => {
    if (!n.is_read) { api.put(`/notifications/${n.id}/read`).catch(() => {}); setItems((l) => l.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x))); }
    const d = typeof n.data === 'string' ? JSON.parse(n.data) : n.data ?? {};
    if (d.admin && d.orderId) router.push({ pathname: '/admin/order-detail', params: { id: String(d.orderId) } });
    else if (d.orderId) router.push('/orders');
    else if (d.productId) router.push(`/product/${d.productId}`);
  };

  if (loading) return <Loader />;
  return (
    <FlatList
      data={items} keyExtractor={(n) => String(n.id)} contentContainerStyle={{ padding: 14, flexGrow: 1 }}
      ListEmptyComponent={<EmptyState icon="notifications-off-outline" title={t('no_notifications')} />}
      renderItem={({ item: n }) => (
        <Pressable style={[s.card, !n.is_read && { borderColor: C.accent }]} onPress={() => open(n)}>
          <View style={[s.dot, { backgroundColor: n.is_read ? 'transparent' : C.accent }]} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: C.ink }}>{n.title}</Text>
            <Text style={{ color: C.ink, marginTop: 2 }}>{n.body}</Text>
            <Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>{new Date(n.created_at).toLocaleString()}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={C.muted} />
        </Pressable>
      )}
    />
  );
}

const mk = () => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
