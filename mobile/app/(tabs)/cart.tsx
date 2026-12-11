import React from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import { imgUrl, money } from '../../lib/api';
import { useCart } from '../../store/cartStore';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Cart() {
  const s = useS(mk);
  const t = useT();
  const { lines, setQty, remove, total } = useCart();
  if (!lines.length) return <EmptyState icon="bag-outline" title={t('cart_empty')} text={t('cart_empty_sub')} action={t('start_shopping')} onAction={() => router.push('/(tabs)')} />;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lines} keyExtractor={(l) => l.key} contentContainerStyle={{ padding: 14 }}
        renderItem={({ item: l }) => (
          <View style={s.row}>
            <Image source={{ uri: imgUrl(l.image) }} style={s.img} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: C.ink }} numberOfLines={2}>{l.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{[l.size && `${t('size')} ${l.size}`, l.color].filter(Boolean).join('  |  ')}</Text>
              <Text style={{ fontWeight: '800', marginTop: 4, color: C.ink }}>{money(l.price)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 14 }}>
                <Pressable style={s.q} onPress={() => setQty(l.key, l.qty - 1)}><Ionicons name="remove" size={16} color={C.ink} /></Pressable>
                <Text style={{ fontWeight: '700', color: C.ink }}>{l.qty}</Text>
                <Pressable style={s.q} onPress={() => setQty(l.key, l.qty + 1)}><Ionicons name="add" size={16} color={C.ink} /></Pressable>
              </View>
            </View>
            <Pressable onPress={() => remove(l.key)} hitSlop={10}><Ionicons name="trash-outline" size={20} color={C.sale} /></Pressable>
          </View>
        )}
      />
      <View style={s.footer}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ color: C.muted, fontSize: 16 }}>{t('subtotal')}</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{money(total())}</Text>
        </View>
        <Button title={t('checkout')} onPress={() => router.push('/checkout')} />
      </View>
    </View>
  );
}

const mk = () => StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: C.card, borderRadius: 14, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: C.line },
  img: { width: 78, height: 100, borderRadius: 10, backgroundColor: C.placeholder },
  q: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line },
});
