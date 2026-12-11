import React, { useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductCard from '../../components/ProductCard';
import EmptyState from '../../components/EmptyState';
import { Chip, Loader } from '../../components/ui';
import { api } from '../../lib/api';
import { Product } from '../../lib/types';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

const GENDERS = ['', 'men', 'women', 'kids', 'unisex'];
const SORTS = ['newest', 'price_asc', 'price_desc', 'popular'];

export default function Search() {
  const s = useS(mk);
  const t = useT();
  const [q, setQ] = useState('');
  const [gender, setGender] = useState('');
  const [sort, setSort] = useState('newest');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/products', { params: { search: q || undefined, gender: gender || undefined, sort, minPrice: min || undefined, maxPrice: max || undefined, limit: 40 } });
        setItems(data.items);
      } catch {} finally { setLoading(false); }
    }, 350); // debounce typing
    return () => clearTimeout(id);
  }, [q, gender, sort, min, max]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.box}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('search_ph2')} placeholderTextColor={C.muted} style={{ flex: 1, marginLeft: 8, fontSize: 15, color: C.ink }} returnKeyType="search" />
        {q ? <Pressable onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={C.muted} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6 }}>
        {GENDERS.map((g) => <Chip key={g} on={gender === g} label={g ? t(g) : t('all')} onPress={() => setGender(g)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 6 }}>
        {SORTS.map((x) => <Chip key={x} on={sort === x} label={t('sort_' + x)} onPress={() => setSort(x)} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 6 }}>
        <TextInput value={min} onChangeText={setMin} keyboardType="numeric" placeholder={t('min_price')} placeholderTextColor={C.muted} style={s.price} />
        <TextInput value={max} onChangeText={setMax} keyboardType="numeric" placeholder={t('max_price')} placeholderTextColor={C.muted} style={s.price} />
      </View>
      {loading && !items.length ? <Loader /> : (
        <FlatList
          data={items} numColumns={2} keyExtractor={(p) => String(p.id)} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 6, flexGrow: 1 }}
          renderItem={({ item }) => <ProductCard p={item} />}
          ListEmptyComponent={<EmptyState icon="search-outline" title={t('no_matches')} text={t('no_matches_sub')} />}
        />
      )}
    </View>
  );
}

const mk = () => StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, height: 46, margin: 16, marginBottom: 8, paddingHorizontal: 14 },
  price: { flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 10, height: 40, paddingHorizontal: 12, color: C.ink },
});
