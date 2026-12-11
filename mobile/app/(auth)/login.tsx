import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { api, errMsg } from '../../lib/api';
import { useAuth } from '../../store/authStore';
import { useSettings } from '../../store/settingsStore';
import { LANGS, useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Login() {
  useS(() => 0);
  const t = useT();
  const { lang, setLang } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const setSession = useAuth((s) => s.setSession);

  const submit = async () => {
    if (!email || !password) return Alert.alert(t('login'), `${t('email')} / ${t('password')}`);
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      await setSession(data.token, data.user);
    } catch (e: any) {
      if (e?.response?.data?.code === 'NOT_VERIFIED') router.push({ pathname: '/(auth)/verify', params: { email: e.response.data.email } });
      else Alert.alert(t('login'), errMsg(e));
    } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 20 }}>
          {LANGS.map((l) => (
            <Pressable key={l.code} onPress={() => setLang(l.code)} style={{ paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: lang === l.code ? C.accent : C.muted, fontWeight: lang === l.code ? '800' : '500' }}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ fontSize: 38, fontWeight: '800', color: C.ink, letterSpacing: -1 }}>PMClothing</Text>
        <Text style={{ color: C.muted, marginBottom: 32, marginTop: 4 }}>{t('login_sub')}</Text>
        <Input label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <Input label={t('password')} value={password} onChangeText={setPassword} secureTextEntry />
        <Link href="/(auth)/forgot" style={{ color: C.accent, fontWeight: '600', alignSelf: 'flex-end', marginBottom: 14 }}>{t('forgot_password')}</Link>
        <Button title={t('login')} onPress={submit} loading={loading} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 22 }}>
          <Text style={{ color: C.muted }}>{t('no_account')} </Text>
          <Link href="/(auth)/signup" style={{ color: C.accent, fontWeight: '700' }}>{t('signup')}</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
