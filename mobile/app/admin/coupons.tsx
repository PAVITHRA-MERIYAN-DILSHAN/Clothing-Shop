import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Chip, H, Loader, Panel } from '../../components/ui';
import { api, errMsg } from '../../lib/api';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

interface Coupon { code: string; type: 'percent' | 'fixed'; value: number; min_order: number; max_uses: number | null; used_count: number; expires_at: string | null; active: number; }

export default function Coupons() {
  useS(() => 0);
  const [list, setList] = useState<Coupon[] | null>(null);
  const [f, setF] = useState({ code: '', value: '', min_order: '', max_uses: '', expires_at: '' });
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => { api.get('/admin/coupons').then((r) => setList(r.data)).catch((e) => Alert.alert('Error', errMsg(e))); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async () => {
    setBusy(true);
    try {
      await api.post('/admin/coupons', { ...f, type, value: Number(f.value), min_order: Number(f.min_order) || 0, max_uses: f.max_uses ? Number(f.max_uses) : null, expires_at: f.expires_at || null });
      setF({ code: '', value: '', min_order: '', max_uses: '', expires_at: '' }); load();
    } catch (e) { Alert.alert('Could not save', errMsg(e)); }
    finally { setBusy(false); }
  };

  const remove = (c: Coupon) => Alert.alert('Delete coupon', c.code, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { await api.delete(`/admin/coupons/${c.code}`).catch(() => {}); load(); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Panel>
        <Text style={{ fontWeight: '800', color: C.ink, marginBottom: 10 }}>New coupon</Text>
        <Input label="Code" value={f.code} onChangeText={(v) => setF({ ...f, code: v.toUpperCase() })} autoCapitalize="characters" placeholder="NEWYEAR15" />
        <View style={{ flexDirection: 'row', marginBottom: 10 }}>
          <Chip label="Percent %" on={type === 'percent'} onPress={() => setType('percent')} />
          <Chip label="Fixed LKR" on={type === 'fixed'} onPress={() => setType('fixed')} />
        </View>
        <Input label={type === 'percent' ? 'Discount (%)' : 'Discount (LKR)'} value={f.value} onChangeText={(v) => setF({ ...f, value: v })} keyboardType="numeric" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input label="Min order (LKR)" value={f.min_order} onChangeText={(v) => setF({ ...f, min_order: v })} keyboardType="numeric" placeholder="0" /></View>
          <View style={{ flex: 1 }}><Input label="Max uses" value={f.max_uses} onChangeText={(v) => setF({ ...f, max_uses: v })} keyboardType="number-pad" placeholder="Unlimited" /></View>
        </View>
        <Input label="Expires on (YYYY-MM-DD)" value={f.expires_at} onChangeText={(v) => setF({ ...f, expires_at: v })} placeholder="Optional" />
        <Button title="Save coupon" onPress={add} loading={busy} disabled={!f.code || !f.value} />
      </Panel>

      <H>All coupons</H>
      {!list ? <Loader /> : !list.length ? <Text style={{ color: C.muted }}>No coupons yet.</Text> : list.map((c) => (
        <Panel key={c.code} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', color: C.ink }}>{c.code}  {c.type === 'percent' ? `${c.value}%` : `LKR ${c.value}`}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>
              Min LKR {c.min_order}  |  Used {c.used_count}{c.max_uses ? `/${c.max_uses}` : ''}{c.expires_at ? `  |  Until ${new Date(c.expires_at).toLocaleDateString()}` : ''}
            </Text>
          </View>
          <Switch value={!!c.active} onValueChange={async () => { await api.put(`/admin/coupons/${c.code}/toggle`).catch(() => {}); load(); }} />
          <Pressable onPress={() => remove(c)} hitSlop={8}><Text style={{ color: C.sale, fontWeight: '700' }}>Delete</Text></Pressable>
        </Panel>
      ))}
    </ScrollView>
  );
}
