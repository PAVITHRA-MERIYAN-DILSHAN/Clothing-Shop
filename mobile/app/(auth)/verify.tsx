import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Button from '../../components/Button';
import { api, errMsg } from '../../lib/api';
import { useAuth } from '../../store/authStore';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import { C } from '../../constants/theme';

export default function Verify() {
  const s = useS(mk);
  const t = useT();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(60);
  const input = useRef<TextInput>(null);
  const setSession = useAuth((st) => st.setSession);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const submit = async (value = code) => {
    if (value.length !== 6) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify', { email, code: value });
      await setSession(data.token, data.user); // root layout redirects to the home tab
    } catch (e) { Alert.alert(t('verify_email'), errMsg(e)); setCode(''); }
    finally { setLoading(false); }
  };

  const resend = async () => {
    try { await api.post('/auth/resend', { email }); setWait(60); Alert.alert(t('resend_code'), 'OK'); }
    catch (e) { Alert.alert(t('error'), errMsg(e)); }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 28, fontWeight: '800', color: C.ink }}>{t('check_email')}</Text>
      <Text style={{ color: C.muted, marginTop: 6, marginBottom: 28 }}>{t('code_sent', { email: email ?? '' })}</Text>
      <Pressable onPress={() => input.current?.focus()} style={s.boxes}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={[s.box, code.length === i && { borderColor: C.accent, borderWidth: 2 }]}>
            <Text style={s.digit}>{code[i] ?? ''}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input} value={code} autoFocus keyboardType="number-pad" maxLength={6}
        onChangeText={(v0) => { const v = v0.replace(/\D/g, ''); setCode(v); if (v.length === 6) submit(v); }}
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
      />
      <Button title={t('verify_email')} onPress={() => submit()} loading={loading} style={{ marginTop: 28 }} />
      <Pressable onPress={resend} disabled={wait > 0} style={{ marginTop: 20, alignItems: 'center' }}>
        <Text style={{ color: wait > 0 ? C.muted : C.accent, fontWeight: '700' }}>{wait > 0 ? t('resend_in', { n: wait }) : t('resend_code')}</Text>
      </Pressable>
    </View>
  );
}

const mk = () => StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between' },
  box: { width: 48, height: 58, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 24, fontWeight: '800', color: C.ink },
});
