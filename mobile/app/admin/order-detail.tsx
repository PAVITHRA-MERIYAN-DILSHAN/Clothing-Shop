import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import Button from '../../components/Button';
import StatusBadge from '../../components/StatusBadge';
import Timeline from '../../components/Timeline';
import { H, Loader, Panel } from '../../components/ui';
import { api, errMsg, money } from '../../lib/api';
import { AdminOrder } from '../../lib/types';
import { useAuth } from '../../store/authStore';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function OrderDetail() {
  useS(() => 0);
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const isAdmin = useAuth((u) => u.user?.role === 'admin');
  const [o, setO] = useState<AdminOrder | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    api.get(`/admin/orders/${id}`).then((r) => { setO(r.data); nav.setOptions({ title: `Order #${r.data.id}` }); })
      .catch((e) => Alert.alert('Error', errMsg(e)));
  }, [id]));

  // runs an API call after a confirmation, then shows the fresh order
  const act = (title: string, text: string, call: () => Promise<any>, danger = false) =>
    Alert.alert(title, text, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: danger ? 'destructive' : 'default', onPress: async () => {
        setBusy(true);
        try { const r = await call(); if (r?.data?.id) setO(r.data); }
        catch (e) { Alert.alert('Could not do that', errMsg(e)); }
        finally { setBusy(false); }
      } },
    ]);

  const openLink = async (path: string) => {
    try { const { data } = await api.get(path); Linking.openURL(data.url); } catch (e) { Alert.alert('Error', errMsg(e)); }
  };

  if (!o) return <Loader />;
  const paid = o.status === 'paid';
  const status = (delivery_status: string) => () => api.put(`/admin/orders/${id}/status`, { delivery_status });

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: C.muted }}>{new Date(o.created_at).toLocaleString()}</Text>
        <StatusBadge order={o} />
      </View>

      <H>Customer</H>
      <Panel>
        <Text style={{ fontWeight: '700', color: C.ink }}>{o.customer_name}</Text>
        <Text style={{ color: C.muted }}>{o.customer_email}</Text>
        <Pressable onPress={() => Linking.openURL(`tel:${o.phone}`)}><Text style={{ color: C.accent, fontWeight: '700', marginTop: 6 }}>{o.phone}</Text></Pressable>
        <Text style={{ marginTop: 8, color: C.ink }}>{o.shipping_address}{o.district ? `, ${o.district}` : ''}</Text>
      </Panel>

      <H>Items</H>
      <Panel>
        {o.items.map((i) => (
          <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: C.ink }}>{i.qty} x {i.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join('  |  ')}</Text>
            </View>
            <Text style={{ color: C.ink }}>{money(i.price * i.qty)}</Text>
          </View>
        ))}
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 8 }}>
          <Text style={{ color: C.muted }}>Subtotal: {money(o.subtotal || o.total)}</Text>
          {o.discount > 0 && <Text style={{ color: C.ok }}>Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}: - {money(o.discount)}</Text>}
          <Text style={{ color: C.muted }}>Delivery: {o.delivery_fee > 0 ? money(o.delivery_fee) : 'Free'}</Text>
          <Text style={{ fontWeight: '800', fontSize: 16, marginTop: 4, color: C.ink }}>Total: {money(o.total)}</Text>
        </View>
      </Panel>

      {!!o.events?.length && <><H>Timeline</H><Panel><Timeline events={o.events} /></Panel></>}
      {!!o.cancel_reason && <Text style={{ color: C.muted, marginTop: 10 }}>Cancel reason: {o.cancel_reason}</Text>}

      <View style={{ marginTop: 22, gap: 10 }}>
        {paid && o.delivery_status === 'processing' && <Button title="Mark as shipped" loading={busy} onPress={() => act('Mark as shipped', 'The customer gets an email and a notification.', status('shipped'))} />}
        {paid && o.delivery_status === 'shipped' && <Button title="Mark as delivered" loading={busy} onPress={() => act('Mark as delivered', 'The customer gets an email and can now review the items.', status('delivered'))} />}
        {paid && o.delivery_status === 'shipped' && <Button title="Move back to preparing" variant="outline" loading={busy} onPress={() => act('Move back', 'No email is sent for this change.', status('processing'))} />}
        {paid && o.delivery_status !== 'delivered' && (
          <Button title="Cancel and refund" variant="danger" loading={busy}
            onPress={() => act('Cancel this paid order?', 'Stock goes back and a refund becomes pending.', () => api.post(`/admin/orders/${id}/cancel`, { reason: 'Cancelled by the shop' }), true)} />
        )}
        {o.status === 'pending' && (
          <Button title="Cancel order" variant="danger" loading={busy} onPress={() => act('Cancel order', 'This unpaid order will be cancelled.', () => api.post(`/admin/orders/${id}/cancel`, {}), true)} />
        )}
        {o.status === 'cancelled' && o.refund_status === 'pending' && isAdmin && <>
          <Button title="Refund via PayHere" loading={busy} onPress={() => act('Refund via PayHere', `Send ${money(o.total)} back to the customer.`, () => api.post(`/admin/orders/${id}/refund`, {}), true)} />
          <Button title="Mark as refunded (done manually)" variant="outline" loading={busy} onPress={() => act('Mark as refunded', 'Only do this after you refunded it in the PayHere dashboard.', () => api.post(`/admin/orders/${id}/refund`, { manual: true }))} />
        </>}
        {paid && <Button title="Resend confirmation email" variant="outline" loading={busy} onPress={async () => { setBusy(true); try { await api.post(`/admin/orders/${id}/resend-email`); Alert.alert('Sent', 'Email sent to the customer.'); } catch (e) { Alert.alert('Error', errMsg(e)); } finally { setBusy(false); } }} />}
        {(paid || (o.status === 'cancelled' && o.refund_status !== 'none')) && <Button title="Open invoice (PDF)" variant="outline" onPress={() => openLink(`/admin/orders/${id}/invoice-link`)} />}
      </View>
    </ScrollView>
  );
}
