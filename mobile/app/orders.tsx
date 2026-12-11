import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router, useLocalSearchParams } from 'expo-router';
import { useCart } from '../store/cartStore';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Timeline from '../components/Timeline';
import Button from '../components/Button';
import { Loader } from '../components/ui';
import { api, errMsg, money } from '../lib/api';
import { Order } from '../lib/types';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';
import { C } from '../constants/theme';

export default function Orders() {
  const s = useS(mk);
  const t = useT();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<number | null>(null);
  // the web payment comes back here as /orders?paid=1
  const { paid } = useLocalSearchParams<{ paid?: string }>();
  const clearCart = useCart((c) => c.clear);
  useEffect(() => { if (paid === '1') { clearCart(); router.setParams({ paid: '' }); } }, [paid]);

  const load = () => api.get('/orders').then((r) => setOrders(r.data)).catch(() => {}).finally(() => setLoading(false));
  useFocusEffect(useCallback(() => { load(); }, []));

  const cancel = (o: Order) => {
    const paid = o.status === 'paid';
    Alert.alert(t('cancel_q'), paid ? t('cancel_paid_note') : undefined, [
      { text: t('keep_order'), style: 'cancel' },
      { text: t('yes_cancel'), style: 'destructive', onPress: async () => { try { await api.post(`/orders/${o.id}/cancel`); load(); } catch (e) { Alert.alert(t('error'), errMsg(e)); } } },
    ]);
  };

  const invoice = async (o: Order) => {
    try { const { data } = await api.get(`/orders/${o.id}/invoice-link`); Linking.openURL(data.url); }
    catch (e) { Alert.alert(t('error'), errMsg(e)); }
  };

  if (loading) return <Loader />;
  return (
    <FlatList
      data={orders} keyExtractor={(o) => String(o.id)} contentContainerStyle={{ padding: 14, flexGrow: 1 }}
      ListEmptyComponent={<EmptyState icon="receipt-outline" title={t('no_orders')} text={t('no_orders_sub')} action={t('start_shopping')} onAction={() => router.replace('/(tabs)')} />}
      renderItem={({ item: o }) => {
        const canCancel = o.status === 'pending' || (o.status === 'paid' && o.delivery_status === 'processing');
        const expanded = open === o.id;
        return (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', color: C.ink }}>#{o.id}</Text>
              <StatusBadge order={o} />
            </View>
            <Text style={{ color: C.muted, fontSize: 12, marginVertical: 4 }}>{new Date(o.created_at).toLocaleString()}</Text>
            {o.items.map((i) => (
              <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <Text style={{ color: C.ink, flex: 1 }} numberOfLines={1}>{i.qty} x {i.name}{i.size ? `  (${i.size})` : ''}</Text>
                {o.status === 'paid' && o.delivery_status === 'delivered' && i.product_id
                  ? <Pressable onPress={() => router.push(`/review/${i.product_id}`)}><Text style={{ color: C.accent, fontWeight: '700', fontSize: 12 }}>{t('write_review')}</Text></Pressable> : null}
              </View>
            ))}
            <View style={s.sum}>
              {o.discount > 0 && <Text style={{ color: C.ok, fontSize: 12 }}>{t('discount')}: - {money(o.discount)}{o.coupon_code ? ` (${o.coupon_code})` : ''}</Text>}
              {o.delivery_fee > 0 && <Text style={{ color: C.muted, fontSize: 12 }}>{t('delivery')}: {money(o.delivery_fee)}</Text>}
              <Text style={{ fontWeight: '800', marginTop: 2, color: C.ink }}>{t('total')}: {money(o.total)}</Text>
            </View>

            {expanded && !!o.events?.length && <View style={{ marginTop: 14 }}><Timeline events={o.events} /></View>}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 }}>
              <Pressable onPress={() => setOpen(expanded ? null : o.id)}><Text style={s.link}>{expanded ? t('hide') : t('track')}</Text></Pressable>
              {(o.status === 'paid' || (o.status === 'cancelled' && o.refund_status !== 'none'))
                ? <Pressable onPress={() => invoice(o)}><Text style={s.link}>{t('invoice')}</Text></Pressable> : null}
              {canCancel && <Pressable onPress={() => cancel(o)}><Text style={[s.link, { color: C.sale }]}>{t('cancel_order')}</Text></Pressable>}
            </View>
            {o.status === 'pending' && <Button title={t('pay_now')} onPress={() => router.push(`/payment/${o.id}`)} style={{ marginTop: 12, height: 44 }} />}
          </View>
        );
      }}
    />
  );
}

const mk = () => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 10 },
  sum: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line },
  link: { color: C.accent, fontWeight: '700', fontSize: 13 },
});
