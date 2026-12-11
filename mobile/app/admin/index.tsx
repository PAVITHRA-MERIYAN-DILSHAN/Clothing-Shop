import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { H, Loader, Panel } from '../../components/ui';
import { api, errMsg, money } from '../../lib/api';
import { Stats } from '../../lib/types';
import { useAuth } from '../../store/authStore';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

const TILES: { label: string; icon: keyof typeof Ionicons.glyphMap; path: string; adminOnly?: boolean }[] = [
  { label: 'Customers', icon: 'people-outline', path: '/admin/customers' },
  { label: 'Reports', icon: 'bar-chart-outline', path: '/admin/reports' },
  { label: 'Coupons', icon: 'pricetag-outline', path: '/admin/coupons' },
  { label: 'Categories', icon: 'albums-outline', path: '/admin/categories' },
  { label: 'Staff', icon: 'shield-checkmark-outline', path: '/admin/staff', adminOnly: true },
];

export default function Dashboard() {
  const s = useS(mk);
  const isAdmin = useAuth((u) => u.user?.role === 'admin');
  const isStaff = useAuth((u) => u.user?.role === 'admin' || u.user?.role === 'staff');
  const [st, setSt] = useState<Stats | null>(null);
  const [err, setErr] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!isStaff) return;
    try { setSt((await api.get('/admin/stats')).data); setErr(''); }
    catch (e) { setErr(errMsg(e)); }
    finally { setRefreshing(false); }
  }, [isStaff]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const tiles = (
    <View style={s.tiles}>
      {TILES.filter((x) => !x.adminOnly || isAdmin).map((x) => (
        <Pressable key={x.label} style={s.tile} onPress={() => router.push(x.path as any)}>
          <Ionicons name={x.icon} size={24} color={C.ink} />
          <Text style={s.tileText}>{x.label}</Text>
        </Pressable>
      ))}
    </View>
  );

  if (!isStaff) return null;
  if (err) return <Text style={{ padding: 24, color: C.sale }}>{err}</Text>;
  if (!st) return <Loader />;

  const max = Math.max(...st.week.map((d) => d.revenue), 1);
  const Card = ({ label, value, onPress, tone }: { label: string; value: string | number; onPress?: () => void; tone?: string }) => (
    <Pressable onPress={onPress} style={s.card}>
      <Text style={s.cardLabel}>{label}</Text>
      <Text style={[s.cardValue, tone ? { color: tone } : null]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.ink} />}>
      {tiles}
      <View style={s.grid}>
        <Card label="Revenue (paid)" value={money(st.revenue)} />
        <Card label="Today's orders" value={st.today.orders} />
        <Card label="Waiting to ship" value={st.toShip} tone={st.toShip ? C.warn : C.ink} onPress={() => router.push({ pathname: '/admin/orders', params: { filter: 'toship' } })} />
        <Card label="Refunds to pay" value={st.refundsPending} tone={st.refundsPending ? C.sale : C.ink} onPress={() => router.push({ pathname: '/admin/orders', params: { filter: 'refund' } })} />
      </View>

      <H>Last 7 days</H>
      <Panel style={{ flexDirection: 'row', alignItems: 'flex-end', height: 150, justifyContent: 'space-between' }}>
        {st.week.map((d) => (
          <View key={d.date} style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ fontSize: 9, color: C.muted, marginBottom: 3 }}>{d.revenue ? Math.round(d.revenue / 1000) + 'k' : ''}</Text>
            <View style={{ width: 20, height: Math.max(4, (d.revenue / max) * 90), borderRadius: 5, backgroundColor: d.revenue ? C.accent : C.line }} />
            <Text style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>{d.label}</Text>
          </View>
        ))}
      </Panel>

      <H>Best sellers</H>
      <Panel>
        {st.topProducts.length ? st.topProducts.map((p) => (
          <View key={p.product_id ?? p.name} style={s.line}><Text style={{ flex: 1, color: C.ink }} numberOfLines={1}>{p.name}</Text><Text style={{ fontWeight: '700', color: C.ink }}>{p.sold} sold</Text></View>
        )) : <Text style={{ color: C.muted }}>No paid orders yet.</Text>}
      </Panel>

      <H>Low stock (5 or fewer)</H>
      <Panel>
        {st.lowStock.length ? st.lowStock.map((p) => (
          <Pressable key={p.id} style={s.line} onPress={() => router.push({ pathname: '/admin/product-form', params: { id: String(p.id) } })}>
            <Text style={{ flex: 1, color: C.ink }} numberOfLines={1}>{p.name}</Text>
            <Text style={{ fontWeight: '700', color: p.stock === 0 ? C.sale : C.warn }}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</Text>
          </Pressable>
        )) : <Text style={{ color: C.muted }}>Everything is well stocked.</Text>}
      </Panel>
    </ScrollView>
  );
}

const mk = () => StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  tile: { width: '31%', flexGrow: 1, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingVertical: 16, alignItems: 'center', gap: 6 },
  tileText: { color: C.ink, fontWeight: '600', fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', flexGrow: 1, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  cardLabel: { color: C.muted, fontSize: 12, marginBottom: 6 },
  cardValue: { fontSize: 22, fontWeight: '800', color: C.ink },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, gap: 10 },
});
