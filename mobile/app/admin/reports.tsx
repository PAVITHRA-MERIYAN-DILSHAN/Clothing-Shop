import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Button from '../../components/Button';
import { Chip, H, Loader, Panel } from '../../components/ui';
import { api, errMsg, money } from '../../lib/api';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

interface Report { year: number; months: { month: number; revenue: number; orders: number; units: number }[]; totals: { revenue: number; orders: number; units: number }; }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Reports() {
  useS(() => 0);
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const [r, setR] = useState<Report | null>(null);

  useFocusEffect(useCallback(() => {
    setR(null);
    api.get('/admin/reports/monthly', { params: { year } }).then((x) => setR(x.data)).catch((e) => Alert.alert('Error', errMsg(e)));
  }, [year]));

  const download = async (type: 'orders' | 'customers') => {
    try { const { data } = await api.get('/admin/reports/link', { params: { type, year } }); Linking.openURL(data.url); }
    catch (e) { Alert.alert('Error', errMsg(e)); }
  };

  const max = Math.max(...(r?.months.map((m) => m.revenue) ?? [0]), 1);

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row' }}>{[now, now - 1, now - 2].map((y) => <Chip key={y} label={String(y)} on={year === y} onPress={() => setYear(y)} />)}</View>
      {!r ? <Loader /> : <>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {[['Revenue', money(r.totals.revenue)], ['Orders', String(r.totals.orders)], ['Items sold', String(r.totals.units)]].map(([k, v]) => (
            <Panel key={k} style={{ flex: 1, padding: 12 }}>
              <Text style={{ color: C.muted, fontSize: 11 }}>{k}</Text>
              <Text style={{ color: C.ink, fontWeight: '800', fontSize: 15 }} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
            </Panel>
          ))}
        </View>
        <H>Month by month</H>
        <Panel>
          {r.months.map((m) => (
            <View key={m.month} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: C.ink, fontWeight: '600' }}>{MONTHS[m.month - 1]}</Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>{m.orders} orders  |  {m.units} items  |  {money(m.revenue)}</Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: C.line, marginTop: 4 }}>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: C.accent, width: `${(m.revenue / max) * 100}%` }} />
              </View>
            </View>
          ))}
          <Text style={{ color: C.muted, fontSize: 11 }}>Only paid orders count. Cancelled and refunded orders are left out.</Text>
        </Panel>
        <H>Export (CSV)</H>
        <View style={{ gap: 10 }}>
          <Button title={`All ${year} orders`} variant="outline" onPress={() => download('orders')} />
          <Button title="Customers" variant="outline" onPress={() => download('customers')} />
        </View>
      </>}
    </ScrollView>
  );
}
