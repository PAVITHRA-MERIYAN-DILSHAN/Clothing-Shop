import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, Text } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { Loader } from '../components/ui';
import { api, errMsg } from '../lib/api';
import { Product } from '../lib/types';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';
import { C } from '../constants/theme';

export default function History() {
  useS(() => 0);
  const t = useT();
  const nav = useNavigation();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const clearAll = () => Alert.alert(t('clear'), t('clear_history_q'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('clear'), style: 'destructive', onPress: async () => { try { await api.delete('/history'); setItems([]); } catch (e) { Alert.alert(t('error'), errMsg(e)); } } },
  ]);

  useFocusEffect(useCallback(() => {
    api.get('/history').then((r) => setItems(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []));

  React.useEffect(() => {
    nav.setOptions({ headerRight: () => items.length ? <Pressable onPress={clearAll}><Text style={{ color: C.sale, fontWeight: '700' }}>{t('clear')}</Text></Pressable> : null });
  }, [items.length]);

  if (loading) return <Loader />;
  return (
    <FlatList
      data={items} numColumns={2} keyExtractor={(p) => String(p.id)} contentContainerStyle={{ padding: 6, flexGrow: 1 }}
      renderItem={({ item }) => <ProductCard p={item} />}
      ListEmptyComponent={<EmptyState icon="time-outline" title={t('history_empty')} text={t('history_empty_sub')} action={t('browse')} onAction={() => router.replace('/(tabs)')} />}
    />
  );
}
