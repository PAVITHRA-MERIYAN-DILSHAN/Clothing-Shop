import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api, errMsg, imgUrl, money } from '../lib/api';
import { Product } from '../lib/types';
import { C } from '../constants/theme';
import { useS } from '../lib/hooks';
import { useT } from '../lib/i18n';

export default function ProductCard({ p, onWatchChange }: { p: Product; onWatchChange?: (id: number, on: boolean) => void }) {
  const s = useS(mk);
  const t = useT();
  const [on, setOn] = useState(!!p.is_watchlisted);
  const sale = p.discount_price !== null && p.discount_price !== undefined;

  const toggle = async () => {
    try {
      const { data } = await api.post(`/watchlist/toggle/${p.id}`);
      setOn(data.watchlisted);
      onWatchChange?.(p.id, data.watchlisted);
    } catch (e) { Alert.alert(t('tab_watchlist'), errMsg(e)); }
  };

  return (
    <Pressable style={s.card} onPress={() => router.push(`/product/${p.id}`)}>
      <View>
        <Image source={{ uri: imgUrl(p.images?.[0]) }} style={s.img} />
        {sale && <View style={s.badge}><Text style={s.badgeText}>SALE</Text></View>}
        {p.stock === 0 && <View style={s.sold}><Text style={s.soldText}>{t('sold_out')}</Text></View>}
        <Pressable style={s.heart} onPress={toggle} hitSlop={8}>
          <Ionicons name={on ? 'heart' : 'heart-outline'} size={20} color={on ? C.sale : C.ink} />
        </Pressable>
      </View>
      <View style={{ padding: 10 }}>
        <Text style={s.meta} numberOfLines={1}>{p.brand ?? p.category_name ?? ''}</Text>
        <Text style={s.name} numberOfLines={2}>{p.name}</Text>
        {!!p.rating_count && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
            <Ionicons name="star" size={12} color={C.warn} />
            <Text style={{ fontSize: 12, color: C.muted, marginLeft: 3 }}>{p.rating_avg} ({p.rating_count})</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={s.price}>{money(sale ? p.discount_price! : p.price)}</Text>
          {sale && <Text style={s.old}>{money(p.price)}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

const mk = () => StyleSheet.create({
  card: { flex: 1, backgroundColor: C.card, borderRadius: 14, overflow: 'hidden', margin: 6, borderWidth: 1, borderColor: C.line },
  img: { width: '100%', aspectRatio: 3 / 4, backgroundColor: C.placeholder },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: C.sale, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { color: C.onInk, fontSize: 10, fontWeight: '800' },
  sold: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(18,26,22,0.75)', paddingVertical: 4 },
  soldText: { color: '#FFFFFF', textAlign: 'center', fontSize: 12, fontWeight: '600' },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  meta: { fontSize: 11, color: C.muted },
  name: { fontSize: 14, fontWeight: '600', color: C.ink, marginVertical: 3, minHeight: 36 },
  price: { fontSize: 14, fontWeight: '800', color: C.ink },
  old: { fontSize: 11, color: C.muted, textDecorationLine: 'line-through' },
});
