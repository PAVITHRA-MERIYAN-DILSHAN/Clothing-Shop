import React from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Chip, H, Panel } from '../../components/ui';
import { useAuth } from '../../store/authStore';
import { useCart } from '../../store/cartStore';
import { useSettings } from '../../store/settingsStore';
import { api, imgUrl } from '../../lib/api';
import { LANGS, useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C, ThemeMode } from '../../constants/theme';

export default function Profile() {
  const s = useS(mk);
  const t = useT();
  const { user, logout } = useAuth();
  const clearCart = useCart((c) => c.clear);
  const { lang, theme, setLang, setTheme } = useSettings();
  if (!user) return null;
  const staff = user.role === 'admin' || user.role === 'staff';

  const Row = ({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
    <Pressable style={s.row} onPress={onPress}>
      <Ionicons name={icon} size={22} color={C.ink} />
      <Text style={s.rowText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );

  const doLogout = async () => {
    await api.delete('/auth/push-token').catch(() => {});
    clearCart(); logout();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18 }}>
      <View style={{ alignItems: 'center', marginBottom: 22 }}>
        {user.avatar_url
          ? <Image source={{ uri: imgUrl(user.avatar_url) }} style={s.avatar} />
          : <View style={[s.avatar, { backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: C.onInk, fontSize: 34, fontWeight: '800' }}>{user.name[0]?.toUpperCase()}</Text></View>}
        <Text style={{ fontSize: 22, fontWeight: '800', marginTop: 10, color: C.ink }}>{user.name}</Text>
        <Text style={{ color: C.muted }}>{user.email}</Text>
        {staff && <Text style={s.admin}>{user.role === 'admin' ? 'Admin' : 'Staff'}</Text>}
      </View>

      <View style={s.group}>
        <Row icon="create-outline" label={t('edit_profile')} onPress={() => router.push('/edit-profile')} />
        {!staff && <Row icon="receipt-outline" label={t('my_orders')} onPress={() => router.push('/orders')} />}
        {!staff && <Row icon="time-outline" label={t('recently_viewed')} onPress={() => router.push('/history')} />}
        <Row icon="notifications-outline" label={t('notifications')} onPress={() => router.push('/notifications')} />
      </View>

      <Panel style={{ marginTop: 16 }}>
        <Text style={s.sub}>{t('language')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: -4 }}>
          {LANGS.map((l) => <Chip key={l.code} label={l.label} on={lang === l.code} onPress={() => setLang(l.code)} />)}
        </View>
        <Text style={[s.sub, { marginTop: 10 }]}>{t('appearance')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: -4 }}>
          {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => <Chip key={m} label={t(m)} on={theme === m} onPress={() => setTheme(m)} />)}
        </View>
      </Panel>

      <Pressable style={[s.group, s.row, { marginTop: 16 }]} onPress={() => Alert.alert(t('logout'), t('logout_q'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('logout'), style: 'destructive', onPress: doLogout },
      ])}>
        <Ionicons name="log-out-outline" size={22} color={C.sale} />
        <Text style={[s.rowText, { color: C.sale }]}>{t('logout')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const mk = () => StyleSheet.create({
  avatar: { width: 96, height: 96, borderRadius: 48 },
  admin: { marginTop: 6, backgroundColor: C.accent, color: C.onInk, fontWeight: '700', fontSize: 12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  group: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  rowText: { flex: 1, fontSize: 15, fontWeight: '600', color: C.ink },
  sub: { fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 },
});
