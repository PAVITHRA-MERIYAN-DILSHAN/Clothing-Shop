import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { Chip } from '../../components/ui';
import { api, money } from '../../lib/api';
import { AdminOrder } from '../../lib/types';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

const FILTERS: Record<string, { label: string; params: Record<string, string> }> = {
  all: { label: 'All', params: {} },
  toship: { label: 'To ship', params: { status: 'paid', delivery: 'processing' } },
  refund: { label: 'Refund due', params: { refund: 'pending' } },
  shipped: { label: 'Shipped', params: { delivery: 'shipped' } },
  delivered: { label: 'Delivered', params: { delivery: 'delivered' } },
  pending: { label: 'Awaiting payment', params: { status: 'pending' } },
  cancelled: { label: 'Cancelled', params: { status: 'cancelled' } },
};

export default function AdminOrders() {
  const s = useS(mk);
  const { filter: initial } = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState(initial && FILTERS[initial] ? initial : 'all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<AdminOrder[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);

  const load = useCallback(async (p: number, replace: boolean) => {
    if (busy.current) return;
    busy.current = true; setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', { params: { ...FILTERS[filter].params, search: search || undefined, page: p, limit: 20 } });
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setPage(p); setPages(data.pages);
    } catch {} finally { busy.current = false; setLoading(false); }
  }, [filter, search]);

  useEffect(() => { const id = setTimeout(() => load(1, true), 300); return () => clearTimeout(id); }, [filter, search]);
  useFocusEffect(useCallback(() => { if (!busy.current) load(1, true); }, [load]));

  return (
    <View style={{ flex: 1 }}>
      <View style={s.box}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Order number, name or email" placeholderTextColor={C.muted} style={{ flex: 1, marginLeft: 8, color: C.ink }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 8 }}>
        {Object.entries(FILTERS).map(([k, f]) => <Chip key={k} label={f.label} on={filter === k} onPress={() => setFilter(k)} />)}
      </ScrollView>
      <FlatList
        data={items} keyExtractor={(o) => String(o.id)} contentContainerStyle={{ padding: 14, flexGrow: 1 }}
        onEndReachedThreshold={0.4} onEndReached={() => { if (page < pages) load(page + 1, false); }}
        ListEmptyComponent={!loading ? <EmptyState icon="receipt-outline" title="No orders here" text="Try another filter or search." /> : null}
        renderItem={({ item: o }) => (
          <Pressable style={s.card} onPress={() => router.push({ pathname: '/admin/order-detail', params: { id: String(o.id) } })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', fontSize: 15, color: C.ink }}>Order #{o.id}</Text>
              <StatusBadge order={o} />
            </View>
            <Text style={{ color: C.ink, marginTop: 6 }}>{o.customer_name}{o.district ? `  |  ${o.district}` : ''}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>{new Date(o.created_at).toLocaleString()}  |  {o.items.reduce((n, i) => n + i.qty, 0)} items</Text>
            <Text style={{ fontWeight: '800', marginTop: 6, color: C.ink }}>{money(o.total)}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const mk = () => StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, height: 44, margin: 14, marginBottom: 8, paddingHorizontal: 14 },
  card: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 10 },
});
