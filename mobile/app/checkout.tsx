import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Button from '../components/Button';
import Input from '../components/Input';
import { H, Panel } from '../components/ui';
import { api, errMsg, money } from '../lib/api';
import { Quote } from '../lib/types';
import { useCart } from '../store/cartStore';
import { useAuth } from '../store/authStore';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';
import { C } from '../constants/theme';

export default function Checkout() {
  const s = useS(mk);
  const t = useT();
  const user = useAuth((u) => u.user);
  const lines = useCart((c) => c.lines);
  const [address, setAddress] = useState(user?.address ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [district, setDistrict] = useState('');
  const [info, setInfo] = useState<{ districts: { name: string; fee: number }[]; freeOver: number } | null>(null);
  const [picking, setPicking] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [applied, setApplied] = useState('');
  const [couponErr, setCouponErr] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const items = lines.map((l) => ({ productId: l.productId, size: l.size, color: l.color, qty: l.qty }));

  useEffect(() => { api.get('/orders/delivery-info').then((r) => setInfo(r.data)).catch(() => {}); }, []);

  const run = async (coupon: string, fromApply = false) => {
    if (!district) return;
    try {
      const { data } = await api.post('/orders/quote', { items, district, coupon: coupon || undefined });
      setQuote(data); setErr('');
      if (fromApply) { setApplied(coupon); setCouponErr(''); }
    } catch (e) { if (fromApply) setCouponErr(errMsg(e)); else setErr(errMsg(e)); }
  };
  useEffect(() => { run(applied); }, [district]);

  const pay = async () => {
    if (!address.trim() || !phone.trim() || !district) return Alert.alert(t('checkout'), t('fill_details'));
    setLoading(true);
    try {
      const { data } = await api.post('/orders', { items, shippingAddress: address.trim(), phone: phone.trim(), district, coupon: applied || undefined });
      router.replace(`/payment/${data.orderId}`);
    } catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setLoading(false); }
  };

  const Row = ({ label, value, bold, color }: { label: string; value: string; bold?: boolean; color?: string }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
      <Text style={{ color: bold ? C.ink : C.muted, fontWeight: bold ? '800' : '400', fontSize: bold ? 17 : 14 }}>{label}</Text>
      <Text style={{ color: color ?? C.ink, fontWeight: bold ? '800' : '600', fontSize: bold ? 20 : 14 }}>{value}</Text>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <H style={{ marginTop: 0 }}>{t('delivery_details')}</H>
      <Input label={t('address')} value={address} onChangeText={setAddress} multiline />
      <Input label={t('phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Text style={s.label}>{t('district')}</Text>
      <Pressable style={s.select} onPress={() => setPicking(true)}>
        <Text style={{ color: district ? C.ink : C.muted, fontSize: 15 }}>{district || t('select_district')}</Text>
        <Ionicons name="chevron-down" size={18} color={C.muted} />
      </Pressable>
      {!!info && <Text style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>{t('free_over', { amount: money(info.freeOver) })}</Text>}

      <H>{t('coupon')}</H>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Input value={codeInput} onChangeText={(v) => setCodeInput(v.toUpperCase())} autoCapitalize="characters" placeholder="WELCOME10" /></View>
        <Pressable style={s.apply} onPress={() => run(codeInput.trim(), true)} disabled={!district || !codeInput.trim()}>
          <Text style={{ color: C.onInk, fontWeight: '700', opacity: !district || !codeInput.trim() ? 0.4 : 1 }}>{t('apply')}</Text>
        </Pressable>
      </View>
      {!!couponErr && <Text style={{ color: C.sale, marginTop: -6, marginBottom: 6 }}>{couponErr}</Text>}
      {!!applied && !couponErr && <Text style={{ color: C.ok, marginTop: -6, marginBottom: 6 }}>{t('coupon_applied')}: {applied}</Text>}

      <H>{t('order_summary')}</H>
      <Panel>
        {lines.map((l) => (
          <View key={l.key} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ flex: 1, color: C.ink }} numberOfLines={1}>{l.qty} x {l.name}{l.size ? ` (${l.size})` : ''}</Text>
            <Text style={{ fontWeight: '600', color: C.ink }}>{money(l.price * l.qty)}</Text>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: C.line, marginVertical: 8 }} />
        {quote ? <>
          <Row label={t('subtotal')} value={money(quote.subtotal)} />
          {quote.discount > 0 && <Row label={t('discount')} value={'- ' + money(quote.discount)} color={C.ok} />}
          <Row label={t('delivery')} value={quote.deliveryFee ? money(quote.deliveryFee) : t('free')} />
          <Row label={t('total')} value={money(quote.total)} bold />
        </> : <Text style={{ color: C.muted }}>{district ? '...' : t('select_district')}</Text>}
        {!!err && <Text style={{ color: C.sale, marginTop: 4 }}>{err}</Text>}
      </Panel>

      <Button title={t('pay_payhere')} onPress={pay} loading={loading} disabled={!lines.length || !quote} style={{ marginTop: 22 }} />

      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{t('select_district')}</Text>
            <Pressable onPress={() => setPicking(false)}><Ionicons name="close" size={26} color={C.ink} /></Pressable>
          </View>
          <FlatList
            data={info?.districts ?? []} keyExtractor={(d) => d.name}
            renderItem={({ item }) => (
              <Pressable style={s.opt} onPress={() => { setDistrict(item.name); setPicking(false); }}>
                <Text style={{ color: C.ink, fontWeight: item.name === district ? '800' : '400' }}>{item.name}</Text>
                <Text style={{ color: C.muted }}>{money(item.fee)}</Text>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}

const mk = () => StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: C.ink, marginBottom: 6 },
  select: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, height: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  apply: { backgroundColor: C.ink, borderRadius: 12, height: 48, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  opt: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
});
