import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { H, Stars } from '../../components/ui';
import { api, errMsg, imgUrl, uploadImage } from '../../lib/api';
import { ReviewData } from '../../lib/types';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function ReviewScreen() {
  useS(() => 0);
  const t = useT();
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/reviews/product/${productId}`).then(({ data }: { data: ReviewData }) => {
      if (data.mine) { setRating(data.mine.rating); setComment(data.mine.comment ?? ''); setPhoto(data.mine.image_url); }
    }).catch(() => {});
  }, [productId]);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (r.canceled) return;
    setBusy(true);
    try { setPhoto(await uploadImage(r.assets[0].uri)); } catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    if (!rating) return Alert.alert(t('write_review'), t('pick_rating'));
    setBusy(true);
    try {
      await api.post(`/reviews/product/${productId}`, { rating, comment, image_url: photo });
      Alert.alert(t('thanks_review'), '', [{ text: t('ok'), onPress: () => router.back() }]);
    } catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
      <H style={{ marginTop: 0 }}>{t('your_rating')}</H>
      <Stars value={rating} size={38} onChange={setRating} />
      <View style={{ height: 18 }} />
      <Input label={t('your_comment')} value={comment} onChangeText={setComment} multiline />
      <Pressable onPress={pick} style={{ marginBottom: 20 }}>
        {photo ? <Image source={{ uri: imgUrl(photo) }} style={{ width: 110, height: 110, borderRadius: 12 }} /> : (
          <View style={{ width: 110, height: 110, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="camera-outline" size={26} color={C.muted} /><Text style={{ color: C.muted, fontSize: 12 }}>{t('add_photo')}</Text>
          </View>
        )}
      </Pressable>
      <Button title={t('submit_review')} onPress={submit} loading={busy} />
    </ScrollView>
  );
}
