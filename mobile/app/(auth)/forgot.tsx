import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link, router } from 'expo-router';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { api, errMsg } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

// step 1: email -> code by email. step 2: code + new password
export default function Forgot() {
  useS(() => 0);
  const t = useT();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try { await api.post('/auth/forgot', { email }); setStep(2); }
    catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setLoading(false); }
  };

  const reset = async () => {
    setLoading(true);
    try {
      await api.post('/auth/reset', { email, code, newPassword: pw });
      Alert.alert(t('reset_password'), t('reset_done'), [{ text: t('ok'), onPress: () => router.replace('/(auth)/login') }]);
    } catch (e) { Alert.alert(t('error'), errMsg(e)); }
    finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 28, fontWeight: '800', color: C.ink }}>{t('reset_password')}</Text>
        <Text style={{ color: C.muted, marginTop: 6, marginBottom: 26 }}>{step === 1 ? t('reset_sub') : t('code_sent', { email })}</Text>
        {step === 1 ? (
          <>
            <Input label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Button title={t('send_reset')} onPress={send} loading={loading} />
          </>
        ) : (
          <>
            <Input label={t('code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} />
            <Input label={t('new_password')} value={pw} onChangeText={setPw} secureTextEntry />
            <Button title={t('reset_btn')} onPress={reset} loading={loading} disabled={code.length !== 6 || pw.length < 6} />
          </>
        )}
        <Link href="/(auth)/login" style={{ color: C.accent, fontWeight: '700', textAlign: 'center', marginTop: 24 }}>{t('back_to_login')}</Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
