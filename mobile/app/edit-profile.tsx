import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import Button from '../components/Button';
import Input from '../components/Input';
import { api, errMsg, imgUrl, uploadImage } from '../lib/api';
import { useAuth } from '../store/authStore';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';
import { C } from '../constants/theme';

export default function EditProfile() {
  useS(() => 0);
  const t = useT();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [avatar, setAvatar] = useState(user?.avatar_url ?? '');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled) return;
    try { setAvatar(await uploadImage(r.assets[0].uri)); } catch (e) { Alert.alert(t('error'), errMsg(e)); }
  };

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.put('/auth/me', { name, phone, address, avatar_url: avatar });
      setUser(data);
      if (cur || next) await api.put('/auth/me/password', { currentPassword: cur, newPassword: next });
      Alert.alert(t('saved'), t('profile_updated'), [{ text: t('ok'), onPress: () => router.back() }]);
    } catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={pick} style={{ alignItems: 'center', marginBottom: 20 }}>
        {avatar ? <Image source={{ uri: imgUrl(avatar) }} style={{ width: 96, height: 96, borderRadius: 48 }} />
          : <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: C.line }} />}
        <Text style={{ color: C.accent, fontWeight: '700', marginTop: 8 }}>{t('change_photo')}</Text>
      </Pressable>
      <Input label={t('full_name')} value={name} onChangeText={setName} />
      <Input label={t('phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Input label={t('address')} value={address} onChangeText={setAddress} multiline />
      <Text style={{ fontWeight: '800', fontSize: 16, marginVertical: 10, color: C.ink }}>{t('change_password')}</Text>
      <Input label={t('current_password')} value={cur} onChangeText={setCur} secureTextEntry />
      <Input label={t('new_password')} value={next} onChangeText={setNext} secureTextEntry />
      <Button title={t('save_changes')} onPress={save} loading={busy} />
    </ScrollView>
  );
}
