import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { H, Loader, Panel } from '../../components/ui';
import { api, errMsg } from '../../lib/api';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

interface Member { id: number; name: string; email: string; }

export default function Staff() {
  useS(() => 0);
  const [list, setList] = useState<Member[] | null>(null);
  const [f, setF] = useState({ email: '', name: '', password: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => { api.get('/admin/staff').then((r) => setList(r.data)).catch((e) => Alert.alert('Error', errMsg(e))); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/admin/staff', f);
      Alert.alert('Done', data.promoted ? 'That customer is now staff.' : 'Staff account created. Share the email and password with them.');
      setF({ email: '', name: '', password: '' }); load();
    } catch (e) { Alert.alert('Could not add', errMsg(e)); }
    finally { setBusy(false); }
  };

  const remove = (m: Member) => Alert.alert('Remove staff', `${m.name} becomes a normal customer.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => { await api.delete(`/admin/staff/${m.id}`).catch(() => {}); load(); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: C.muted, marginBottom: 10 }}>Staff can see orders and mark them shipped or delivered. They cannot edit products, see reports or refund money.</Text>
      <Panel>
        <Input label="Email" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} autoCapitalize="none" keyboardType="email-address" />
        <Input label="Name (new accounts only)" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        <Input label="Password (new accounts only)" value={f.password} onChangeText={(v) => setF({ ...f, password: v })} secureTextEntry />
        <Button title="Add staff member" onPress={add} loading={busy} disabled={!f.email} />
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>If the email already belongs to a customer, they are promoted and the other fields are ignored.</Text>
      </Panel>
      <H>Team</H>
      {!list ? <Loader /> : !list.length ? <Text style={{ color: C.muted }}>No staff yet.</Text> : list.map((m) => (
        <Panel key={m.id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{m.name}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{m.email}</Text></View>
          <Pressable onPress={() => remove(m)} hitSlop={8}><Text style={{ color: C.sale, fontWeight: '700' }}>Remove</Text></Pressable>
        </Panel>
      ))}
    </ScrollView>
  );
}
