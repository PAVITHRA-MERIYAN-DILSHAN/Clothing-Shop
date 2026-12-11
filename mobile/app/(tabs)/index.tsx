import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ProductCard from '../../components/ProductCard';
import { Chip } from '../../components/ui';
import { api } from '../../lib/api';
import { Category, Product } from '../../lib/types';
import { useAuth } from '../../store/authStore';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Home() {
  const s = useS(mk);
  const t = useT();
  const user = useAuth((u) => u.user);
  const [cats, setCats] = useState<Category[]>([]);
  const [cat, setCat] = useState<number | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(0);
  const busy = useRef(false);

  const load = useCallback(async (p: number, replace: boolean) => {
    if (busy.current) return;
    busy.current = true; setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { page: p, limit: 10, category: cat ?? undefined } });
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setPage(p); setPages(data.pages);
    } catch {} finally { busy.current = false; setLoading(false); setRefreshing(false); }
  }, [cat]);

  useEffect(() => { api.get('/products/categories').then((r) => setCats(r.data)).catch(() => {}); }, []);
  useEffect(() => { load(1, true); }, [cat]);
  useFocusEffect(useCallback(() => { api.get('/notifications/unread').then((r) => setUnread(r.data.count)).catch(() => {}); }, []));

  const Header = (
    <View>
      <View style={s.top}>
        <View>
          <Text style={s.hello}>{t('hello', { name: user?.name?.split(' ')[0] ?? '' })}</Text>
          <Text style={s.title}>{t('find_fit')}</Text>
        </View>
        <Pressable onPress={() => router.push('/notifications')} style={s.bell} hitSlop={8}>
          <Ionicons name="notifications-outline" size={22} color={C.ink} />
          {unread > 0 && <View style={s.dot}><Text style={s.dotText}>{unread > 9 ? '9+' : unread}</Text></View>}
        </Pressable>
      </View>
      <Pressable style={s.search} onPress={() => router.push('/(tabs)/search')}>
        <Ionicons name="search" size={18} color={C.muted} />
        <Text style={{ color: C.muted, marginLeft: 8 }}>{t('search_ph')}</Text>
      </Pressable>
      <FlatList
        horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }} contentContainerStyle={{ paddingHorizontal: 10 }}
        data={[{ id: 0, name: t('all') }, ...cats]} keyExtractor={(c) => String(c.id)}
        renderItem={({ item }) => <Chip label={item.name} on={(item.id || null) === cat} onPress={() => setCat(item.id || null)} />}
      />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <FlatList
        data={items} numColumns={2} keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 24 }}
        ListHeaderComponent={Header}
        renderItem={({ item }) => <ProductCard p={item} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => { if (page < pages) load(page + 1, false); }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(1, true); }} tintColor={C.ink} />}
        ListFooterComponent={loading ? <ActivityIndicator style={{ margin: 20 }} color={C.ink} /> : null}
        ListEmptyComponent={!loading ? <Text style={{ textAlign: 'center', color: C.muted, marginTop: 40 }}>{t('no_products')}</Text> : null}
      />
    </SafeAreaView>
  );
}

const mk = () => StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hello: { color: C.muted, fontSize: 14 },
  title: { color: C.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.sale, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { color: C.onInk, fontSize: 10, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, height: 46, marginHorizontal: 16, marginTop: 14, paddingHorizontal: 14 },
});
