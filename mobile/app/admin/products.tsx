import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Loader } from '../../components/ui';
import { api, errMsg, imgUrl, money } from '../../lib/api';
import { Product } from '../../lib/types';
import { useAuth } from '../../store/authStore';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function ManageProducts() {
  useS(() => 0);
  const isAdmin = useAuth((u) => u.user?.role === 'admin');
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => api.get('/products', { params: { limit: 50 } }).then((r) => setItems(r.data.items)).catch(() => {}).finally(() => setLoading(false));
  useFocusEffect(useCallback(() => { load(); }, []));

  const del = (p: Product) => Alert.alert('Delete product', `Delete "${p.name}"?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.delete(`/products/${p.id}`); setItems((l) => l.filter((x) => x.id !== p.id)); } catch (e) { Alert.alert('Error', errMsg(e)); } } },
  ]);

  if (loading) return <Loader />;
  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={items} keyExtractor={(p) => String(p.id)} contentContainerStyle={{ padding: 14, paddingBottom: 90 }}
        renderItem={({ item: p }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 10, marginBottom: 8 }}>
            <Image source={{ uri: imgUrl(p.images?.[0]) }} style={{ width: 54, height: 68, borderRadius: 8, backgroundColor: C.placeholder }} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: C.ink }} numberOfLines={1}>{p.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{money(p.discount_price ?? p.price)}  |  Stock {p.stock}</Text>
            </View>
            <Pressable hitSlop={8} style={{ padding: 8 }} onPress={() => router.push({ pathname: '/admin/product-form', params: { id: String(p.id) } })}><Ionicons name="create-outline" size={22} color={C.accent} /></Pressable>
            {isAdmin && <Pressable hitSlop={8} style={{ padding: 8 }} onPress={() => del(p)}><Ionicons name="trash-outline" size={22} color={C.sale} /></Pressable>}
          </View>
        )}
      />
      <Pressable onPress={() => router.push('/admin/product-form')} style={{ position: 'absolute', right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="add" size={28} color={C.onInk} />
      </Pressable>
    </View>
  );
}
