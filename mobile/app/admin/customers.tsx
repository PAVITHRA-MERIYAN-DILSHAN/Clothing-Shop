import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Text, TextInput, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EmptyState from '../../components/EmptyState';
import { api, money } from '../../lib/api';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

interface Customer { id: number; name: string; email: string; phone: string | null; created_at: string; orders: number; spent: number; }

export default function Customers() {
  const s = useS(mk);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);

  const load = useCallback(async (p: number, replace: boolean) => {
    if (busy.current) return;
    busy.current = true; setLoading(true);
    try {
      const { data } = await api.get('/admin/customers', { params: { search: search || undefined, page: p } });
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setPage(p); setPages(data.pages); setTotal(data.total);
    } catch {} finally { busy.current = false; setLoading(false); }
  }, [search]);

  useEffect(() => { const id = setTimeout(() => load(1, true), 300); return () => clearTimeout(id); }, [search]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.box}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search name or email" placeholderTextColor={C.muted} style={{ flex: 1, marginLeft: 8, color: C.ink }} />
      </View>
      <Text style={{ marginHorizontal: 16, color: C.muted, marginBottom: 6 }}>{total} customers</Text>
      <FlatList
        data={items} keyExtractor={(c) => String(c.id)} contentContainerStyle={{ padding: 14, paddingTop: 4, flexGrow: 1 }}
        onEndReachedThreshold={0.4} onEndReached={() => { if (page < pages) load(page + 1, false); }}
        ListEmptyComponent={!loading ? <EmptyState icon="people-outline" title="No customers found" /> : null}
        renderItem={({ item: c }) => (
          <View style={s.card}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>{c.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{c.email}{c.phone ? `  |  ${c.phone}` : ''}</Text>
              <Text style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>Joined {new Date(c.created_at).toLocaleDateString()}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontWeight: '800', color: C.ink }}>{money(c.spent)}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{c.orders} orders</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const mk = () => StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, height: 44, margin: 14, marginBottom: 8, paddingHorizontal: 14 },
  card: { flexDirection: 'row', gap: 10, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 8 },
});
