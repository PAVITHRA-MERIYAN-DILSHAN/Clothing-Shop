import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Chip, H } from '../../components/ui';
import { api, errMsg, imgUrl, uploadImage } from '../../lib/api';
import { Category } from '../../lib/types';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

const GENDERS = ['men', 'women', 'kids', 'unisex'];
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
interface Row { size: string; color: string; stock: string; }

export default function ProductForm() {
  useS(() => 0);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const nav = useNavigation();
  const [cats, setCats] = useState<Category[]>([]);
  const [f, setF] = useState({ name: '', description: '', price: '', discount_price: '', brand: '', stock: '' });
  const [gender, setGender] = useState('unisex');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [genSizes, setGenSizes] = useState('');
  const [genColors, setGenColors] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const setRow = (i: number, k: keyof Row, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  useEffect(() => {
    nav.setOptions({ title: id ? 'Edit product' : 'Add product' });
    api.get('/products/categories').then((r) => setCats(r.data)).catch(() => {});
    if (id) api.get(`/products/${id}`).then(({ data: p }) => {
      setF({ name: p.name, description: p.description ?? '', price: String(p.price), discount_price: p.discount_price ? String(p.discount_price) : '', brand: p.brand ?? '', stock: String(p.stock) });
      setGender(p.gender); setCategoryId(p.category_id); setImages(p.images ?? []);
      setRows((p.variants ?? []).map((v: any) => ({ size: v.size, color: v.color, stock: String(v.stock) })));
    }).catch((e) => Alert.alert('Error', errMsg(e)));
  }, [id]);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 5, quality: 0.7 });
    if (r.canceled) return;
    setBusy(true);
    try { const urls = await Promise.all(r.assets.map((a) => uploadImage(a.uri))); setImages((o) => [...o, ...urls].slice(0, 6)); }
    catch (e) { Alert.alert('Upload failed', errMsg(e)); }
    finally { setBusy(false); }
  };

  // sizes x colours -> one row each, keeps stock of rows that already exist
  const generate = () => {
    const sizes = list(genSizes), colors = list(genColors);
    if (!sizes.length && !colors.length) return Alert.alert('Options', 'Type sizes and/or colours first, for example S, M, L');
    const out: Row[] = [];
    for (const s of sizes.length ? sizes : ['']) for (const c of colors.length ? colors : ['']) {
      const old = rows.find((r) => r.size === s && r.color === c);
      out.push({ size: s, color: c, stock: old?.stock ?? '5' });
    }
    setRows(out);
  };

  const reset = () => {
    setF({ name: '', description: '', price: '', discount_price: '', brand: '', stock: '' });
    setGender('unisex'); setCategoryId(null); setImages([]); setRows([]); setGenSizes(''); setGenColors('');
  };

  const save = async () => {
    setBusy(true);
    try {
      const body = {
        ...f, price: Number(f.price), discount_price: f.discount_price ? Number(f.discount_price) : null, stock: Number(f.stock || 0),
        gender, category_id: categoryId, images,
        variants: rows.map((r) => ({ size: r.size.trim(), color: r.color.trim(), stock: Number(r.stock) || 0 })),
      };
      if (id) {
        await api.put(`/products/${id}`, body);
        Alert.alert('Saved', 'Product updated.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        await api.post('/products', body);
        Alert.alert('Product added', '', [
          { text: 'Add another', onPress: reset },
          { text: 'View products', onPress: () => router.push('/admin/products') },
        ]);
      }
    } catch (e) { Alert.alert('Could not save', errMsg(e)); }
    finally { setBusy(false); }
  };

  const total = rows.reduce((n, r) => n + (Number(r.stock) || 0), 0);
  const cell = { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 10, height: 42, paddingHorizontal: 10, color: C.ink } as const;

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontWeight: '700', marginBottom: 8, color: C.ink }}>Photos</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
        {images.map((u, i) => (
          <View key={u + i} style={{ marginRight: 10 }}>
            <Image source={{ uri: imgUrl(u) }} style={{ width: 80, height: 104, borderRadius: 10, backgroundColor: C.placeholder }} />
            <Pressable onPress={() => setImages((o) => o.filter((_, j) => j !== i))} style={{ position: 'absolute', top: 4, right: 4, backgroundColor: C.card, borderRadius: 10 }}><Ionicons name="close-circle" size={20} color={C.sale} /></Pressable>
          </View>
        ))}
        <Pressable onPress={pick} style={{ width: 80, height: 104, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="camera-outline" size={26} color={C.muted} /><Text style={{ color: C.muted, fontSize: 12 }}>Add</Text>
        </Pressable>
      </ScrollView>

      <Input label="Name" value={f.name} onChangeText={set('name')} placeholder="Linen Summer Shirt" />
      <Input label="Description" value={f.description} onChangeText={set('description')} multiline />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Input label="Price (LKR)" value={f.price} onChangeText={set('price')} keyboardType="numeric" /></View>
        <View style={{ flex: 1 }}><Input label="Sale price" value={f.discount_price} onChangeText={set('discount_price')} keyboardType="numeric" placeholder="Optional" /></View>
      </View>
      <Input label="Brand" value={f.brand} onChangeText={set('brand')} />

      <Text style={{ fontWeight: '700', marginBottom: 8, color: C.ink }}>For</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>{GENDERS.map((g) => <Chip key={g} on={gender === g} label={g} onPress={() => setGender(g)} />)}</View>
      <Text style={{ fontWeight: '700', marginBottom: 8, color: C.ink }}>Category</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>{cats.map((c) => <Chip key={c.id} on={categoryId === c.id} label={c.name} onPress={() => setCategoryId(c.id)} />)}</View>

      <H>Stock by size and colour</H>
      <Text style={{ color: C.muted, fontSize: 12, marginBottom: 10 }}>Type sizes and colours, press Generate, then set the stock of each option. Leave the list empty to use one total stock number.</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        <TextInput value={genSizes} onChangeText={setGenSizes} placeholder="Sizes: S, M, L" placeholderTextColor={C.muted} autoCapitalize="characters" style={[cell, { flex: 1 }]} />
        <TextInput value={genColors} onChangeText={setGenColors} placeholder="Colours: Black, White" placeholderTextColor={C.muted} style={[cell, { flex: 1 }]} />
      </View>
      <Button title="Generate options" variant="outline" onPress={generate} style={{ height: 42, marginBottom: 12 }} />

      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'center' }}>
          <TextInput value={r.size} onChangeText={(v) => setRow(i, 'size', v)} placeholder="Size" placeholderTextColor={C.muted} style={[cell, { width: 70 }]} />
          <TextInput value={r.color} onChangeText={(v) => setRow(i, 'color', v)} placeholder="Colour" placeholderTextColor={C.muted} style={[cell, { flex: 1 }]} />
          <TextInput value={r.stock} onChangeText={(v) => setRow(i, 'stock', v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="Qty" placeholderTextColor={C.muted} style={[cell, { width: 64, textAlign: 'center' }]} />
          <Pressable onPress={() => setRows((l) => l.filter((_, j) => j !== i))} hitSlop={8}><Ionicons name="trash-outline" size={20} color={C.sale} /></Pressable>
        </View>
      ))}
      <Pressable onPress={() => setRows((l) => [...l, { size: '', color: '', stock: '0' }])} style={{ marginBottom: 12 }}><Text style={{ color: C.accent, fontWeight: '700' }}>+ Add one option</Text></Pressable>

      {rows.length ? <Text style={{ color: C.muted, marginBottom: 18 }}>Total stock: {total}</Text>
        : <Input label="Total stock" value={f.stock} onChangeText={set('stock')} keyboardType="number-pad" />}

      <Button title={id ? 'Save changes' : 'Add product'} onPress={save} loading={busy} />
    </ScrollView>
  );
}
