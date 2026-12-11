import React, { useCallback, useState } from 'react';
import { FlatList } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import ProductCard from '../../components/ProductCard';
import EmptyState from '../../components/EmptyState';
import { Loader } from '../../components/ui';
import { api } from '../../lib/api';
import { Product } from '../../lib/types';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';

export default function Watchlist() {
  useS(() => 0);
  const t = useT();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    api.get('/watchlist').then((r) => setItems(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []));

  if (loading) return <Loader />;
  return (
    <FlatList
      data={items} numColumns={2} keyExtractor={(p) => String(p.id)} contentContainerStyle={{ padding: 6, flexGrow: 1 }}
      renderItem={({ item }) => <ProductCard p={item} onWatchChange={(id, on) => { if (!on) setItems((l) => l.filter((x) => x.id !== id)); }} />}
      ListEmptyComponent={<EmptyState icon="heart-outline" title={t('wl_empty')} text={t('wl_empty_sub')} action={t('browse')} onAction={() => router.push('/(tabs)')} />}
    />
  );
}
