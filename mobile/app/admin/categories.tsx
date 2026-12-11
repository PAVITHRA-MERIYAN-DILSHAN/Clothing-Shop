import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Loader, Panel } from '../../components/ui';
import { api, errMsg } from '../../lib/api';
import { Category } from '../../lib/types';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Categories() {
  useS(() => 0);
  const [list, setList] = useState<Category[] | null>(null);
  const [name, setName] = useState('');

  const load = useCallback(() => { api.get('/products/categories').then((r) => setList(r.data)).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async () => {
    try { await api.post('/products/categories', { name }); setName(''); load(); }
    catch (e) { Alert.alert('Error', errMsg(e)); }
  };
  const remove = (c: Category) => Alert.alert('Delete category', `${c.name}\nProducts in it stay, but lose their category.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { await api.delete(`/products/categories/${c.id}`).catch(() => {}); load(); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 14 }} keyboardShouldPersistTaps="handled">
      <Panel style={{ marginBottom: 14 }}>
        <Input label="New category" value={name} onChangeText={setName} placeholder="Sarongs" />
        <Button title="Add category" onPress={add} disabled={!name.trim()} />
      </Panel>
      {!list ? <Loader /> : list.map((c) => (
        <Panel key={c.id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: C.ink, fontWeight: '600' }}>{c.name}</Text>
          <Pressable onPress={() => remove(c)} hitSlop={8}><Ionicons name="trash-outline" size={20} color={C.sale} /></Pressable>
        </Panel>
      ))}
    </ScrollView>
  );
}
