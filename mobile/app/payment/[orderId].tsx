import React from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, api, errMsg } from '../../lib/api';
import { useCart } from '../../store/cartStore';
import { useT } from '../../lib/i18n';
import { useS } from '../../lib/hooks';
import Button from '../../components/Button';
import { C } from '../../constants/theme';

// Web: the browser goes to PayHere in this same tab and PayHere sends it back to /orders?paid=1.
function WebPay({ orderId }: { orderId: string }) {
  const t = useT();
  const [err, setErr] = React.useState('');
  React.useEffect(() => {
    api.post(`/payments/link/${orderId}`, { origin: window.location.origin })
      .then((r) => window.location.assign(r.data.url))
      .catch((e) => setErr(errMsg(e)));
  }, [orderId]);
  if (!err) return <ActivityIndicator style={{ marginTop: 60 }} color={C.ink} />;
  return (
    <View style={{ padding: 24, gap: 14 }}>
      <Text style={{ color: C.ink, fontSize: 15 }}>{err}</Text>
      <Button title={t('my_orders')} onPress={() => router.replace('/orders')} />
    </View>
  );
}

// Phone: PayHere opens inside a WebView.
function NativePay({ orderId }: { orderId: string }) {
  const t = useT();
  const clear = useCart((s) => s.clear);
  const [token, setToken] = React.useState<string | null>(null);
  const done = React.useRef(false);

  React.useEffect(() => { AsyncStorage.getItem('token').then(setToken); }, []);

  const onNav = (e: WebViewNavigation) => {
    if (done.current) return;
    if (e.url.includes('/api/payments/return')) {
      done.current = true; clear();
      Alert.alert(t('ev_paid'), '', [{ text: t('my_orders'), onPress: () => router.replace('/orders') }]);
    } else if (e.url.includes('/api/payments/cancel')) {
      done.current = true;
      Alert.alert(t('st_cancelled'), '', [{ text: t('ok'), onPress: () => router.replace('/orders') }]);
    }
  };

  if (!token) return <ActivityIndicator style={{ marginTop: 60 }} />;
  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{ uri: `${API_URL}/payments/checkout/${orderId}`, headers: { Authorization: `Bearer ${token}` } }}
        onNavigationStateChange={onNav}
        startInLoadingState
        renderLoading={() => <ActivityIndicator style={{ position: 'absolute', top: '45%', alignSelf: 'center' }} />}
      />
    </View>
  );
}

export default function Payment() {
  useS(() => 0);
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  return Platform.OS === 'web' ? <WebPay orderId={String(orderId)} /> : <NativePay orderId={String(orderId)} />;
}
