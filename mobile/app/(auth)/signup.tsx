import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { api, errMsg } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Signup() {
  useS(() => 0);
  const t = useT();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name || !email || !password) return Alert.alert(t('signup'), t('fill_details'));
    if (password.length < 6) return Alert.alert(t('signup'), '6+ characters');
    if (password !== confirm) return Alert.alert(t('signup'), t('confirm_password'));
    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup', { name, email, password });
      router.push({ pathname: '/(auth)/verify', params: { email: data.email } });
    } catch (e) { Alert.alert(t('signup'), errMsg(e)); }
    finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink }}>{t('create_account')}</Text>
        <Text style={{ color: C.muted, marginBottom: 28, marginTop: 4 }}>{t('signup_sub')}</Text>
        <Input label={t('full_name')} value={name} onChangeText={setName} />
        <Input label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <Input label={t('password')} value={password} onChangeText={setPassword} secureTextEntry />
        <Input label={t('confirm_password')} value={confirm} onChangeText={setConfirm} secureTextEntry />
        <Button title={t('send_code')} onPress={submit} loading={loading} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 22 }}>
          <Text style={{ color: C.muted }}>{t('have_account')} </Text>
          <Link href="/(auth)/login" style={{ color: C.accent, fontWeight: '700' }}>{t('login')}</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
