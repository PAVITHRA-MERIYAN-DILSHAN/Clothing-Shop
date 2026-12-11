import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Dimensions, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Button from '../../components/Button';
import ProductCard from '../../components/ProductCard';
import { Chip, H, Loader, Stars } from '../../components/ui';
import { api, errMsg, imgUrl, money } from '../../lib/api';
import { Product, ReviewData } from '../../lib/types';
import { colorsOf, sizeInStock, sizesOf, stockFor } from '../../lib/variants';
import { useCart } from '../../store/cartStore';
import { useAuth } from '../../store/authStore';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

const W = Dimensions.get('window').width;

export default function ProductPage() {
  const s = useS(mk);
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const isAdmin = useAuth((u) => u.user?.role === 'admin');
  const isStaff = useAuth((u) => u.user?.role === 'admin' || u.user?.role === 'staff');
  const add = useCart((c) => c.add);
  const [p, setP] = useState<Product | null>(null);
  const [rv, setRv] = useState<ReviewData | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [liked, setLiked] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    setP(null);
    api.get(`/products/${id}`).then(({ data }: { data: Product }) => {
      setP(data); setLiked(!!data.is_watchlisted); setQty(1);
      const first = data.variants?.find((v) => v.stock > 0) ?? data.variants?.[0];
      setSize(first ? first.size || null : data.sizes?.[0] ?? null);
      setColor(first ? first.color || null : data.colors?.[0] ?? null);
      nav.setOptions({ title: data.name });
    }).catch((e) => { Alert.alert(t('error'), errMsg(e)); router.back(); });
  }, [id]);

  // reload reviews when coming back from the review screen
  useFocusEffect(useCallback(() => { api.get(`/reviews/product/${id}`).then((r) => setRv(r.data)).catch(() => {}); }, [id]));

  if (!p) return <Loader />;
  const sale = p.discount_price !== null;
  const price = sale ? p.discount_price! : p.price;
  const off = sale ? Math.round((1 - p.discount_price! / p.price) * 100) : 0;
  const images = p.images?.length ? p.images : [null as any];
  const sizes = sizesOf(p);
  const colors = colorsOf(p, size);
  const avail = stockFor(p, size, color);

  const pickSize = (sz: string) => {
    setSize(sz); setQty(1);
    const cs = colorsOf(p, sz);
    if (cs.length && (!color || !cs.includes(color))) setColor(cs.find((c) => stockFor(p, sz, c) > 0) ?? cs[0]);
  };

  const toggle = async () => {
    try { const { data } = await api.post(`/watchlist/toggle/${p.id}`); setLiked(data.watchlisted); }
    catch (e) { Alert.alert(t('tab_watchlist'), errMsg(e)); }
  };

  const addToCart = () => {
    if (avail === 0) return;
    add({ productId: p.id, name: p.name, price, image: p.images?.[0] ?? null, size, color, qty, stock: avail });
    Alert.alert(t('added'), `${p.name} x ${qty}`, [{ text: t('keep_shopping') }, { text: t('view_cart'), onPress: () => router.push('/(tabs)/cart') }]);
  };

  const remove = () => Alert.alert(t('delete'), `"${p.name}"?`, [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: async () => { try { await api.delete(`/products/${p.id}`); router.back(); } catch (e) { Alert.alert(t('error'), errMsg(e)); } } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View>
        <FlatList
          data={images} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(_, i) => String(i)}
          onMomentumScrollEnd={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item }) => <Image source={{ uri: imgUrl(item) }} style={{ width: W, height: W * 1.2, backgroundColor: C.placeholder }} />}
        />
        {images.length > 1 && (
          <View style={s.dots}>{images.map((_: any, i: number) => <View key={i} style={[s.dot, i === slide && { backgroundColor: C.ink, width: 18 }]} />)}</View>
        )}
        <Pressable style={s.heart} onPress={toggle}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={24} color={liked ? C.sale : C.ink} /></Pressable>
      </View>

      <View style={{ padding: 18 }}>
        <Text style={{ color: C.muted }}>{[p.brand, p.category_name, t(p.gender)].filter(Boolean).join('  |  ')}</Text>
        <Text style={s.name}>{p.name}</Text>
        {!!rv?.count && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 }}>
            <Stars value={rv.avg} /><Text style={{ color: C.muted }}>{rv.avg} ({rv.count})</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <Text style={s.price}>{money(price)}</Text>
          {sale && <><Text style={s.old}>{money(p.price)}</Text><Text style={s.off}>{t('off', { n: off })}</Text></>}
        </View>
        <Text style={{ color: avail > 5 ? C.ok : avail > 0 ? C.warn : C.sale, marginTop: 6, fontWeight: '600' }}>
          {avail > 5 ? t('in_stock') : avail > 0 ? t('only_left', { n: avail }) : t('sold_out')}
        </Text>

        {!!sizes.length && <>
          <H>{t('size')}</H>
          <View style={s.row}>{sizes.map((x) => <Chip key={x} label={x} on={size === x} disabled={!sizeInStock(p, x)} onPress={() => pickSize(x)} />)}</View>
        </>}
        {!!colors.length && <>
          <H>{t('colour')}</H>
          <View style={s.row}>{colors.map((x) => <Chip key={x} label={x} on={color === x} disabled={stockFor(p, size, x) === 0} onPress={() => { setColor(x); setQty(1); }} />)}</View>
        </>}

        <H>{t('quantity')}</H>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Pressable style={s.qbtn} onPress={() => setQty(Math.max(1, qty - 1))}><Ionicons name="remove" size={20} color={C.ink} /></Pressable>
          <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{qty}</Text>
          <Pressable style={s.qbtn} onPress={() => setQty(Math.min(avail || 1, qty + 1))}><Ionicons name="add" size={20} color={C.ink} /></Pressable>
        </View>

        <H>{t('details')}</H>
        <Text style={{ color: C.ink, lineHeight: 21 }}>{p.description || '-'}</Text>

        <Button title={avail === 0 ? t('sold_out') : t('add_to_cart')} onPress={addToCart} disabled={avail === 0} style={{ marginTop: 24 }} />
        {isStaff && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Button title="Edit" variant="outline" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/admin/product-form', params: { id: String(p.id) } })} />
            {isAdmin && <Button title={t('delete')} variant="danger" style={{ flex: 1 }} onPress={remove} />}
          </View>
        )}

        <H>{t('reviews')}</H>
        {rv?.canReview && (
          <Button title={rv.mine ? t('edit_review') : t('write_review')} variant="outline" onPress={() => router.push(`/review/${p.id}`)} style={{ marginBottom: 12 }} />
        )}
        {!rv?.items.length ? <Text style={{ color: C.muted }}>{t('no_reviews')}</Text> : rv.items.slice(0, 6).map((r) => (
          <View key={r.id} style={s.review}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>{r.user_name}</Text>
              <Stars value={r.rating} size={13} />
            </View>
            <Text style={{ color: C.muted, fontSize: 11, marginBottom: 4 }}>{t('verified_buyer')}  |  {new Date(r.created_at).toLocaleDateString()}</Text>
            {!!r.comment && <Text style={{ color: C.ink, lineHeight: 20 }}>{r.comment}</Text>}
            {!!r.image_url && <Image source={{ uri: imgUrl(r.image_url) }} style={{ width: 100, height: 100, borderRadius: 10, marginTop: 8 }} />}
          </View>
        ))}
      </View>

      {!!p.related?.length && <>
        <Text style={[s.h2, { marginLeft: 18 }]}>{t('you_may_like')}</Text>
        <FlatList horizontal data={p.related} keyExtractor={(x) => String(x.id)} contentContainerStyle={{ paddingHorizontal: 8 }}
          renderItem={({ item }) => <View style={{ width: 170 }}><ProductCard p={item} /></View>} />
      </>}
    </ScrollView>
  );
}

const mk = () => StyleSheet.create({
  heart: { position: 'absolute', top: 14, right: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(120,120,120,0.5)' },
  name: { fontSize: 24, fontWeight: '800', color: C.ink, marginVertical: 6 },
  price: { fontSize: 22, fontWeight: '800', color: C.ink },
  old: { fontSize: 15, color: C.muted, textDecorationLine: 'line-through' },
  off: { color: C.sale, fontWeight: '700' },
  h2: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  qbtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  review: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, marginBottom: 8 },
});
