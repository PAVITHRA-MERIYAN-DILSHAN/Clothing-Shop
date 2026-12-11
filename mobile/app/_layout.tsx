import '../lib/webAlert';
import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, View, useColorScheme } from 'react-native';
import { Stack, router, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../store/authStore';
import { useSettings } from '../store/settingsStore';
import { registerForPush } from '../lib/push';
import { useT } from '../lib/i18n';
import { C } from '../constants/theme';

export default function RootLayout() {
  const t = useT();
  useSettings((s) => s.rev); // re-render on theme change
  const hydrated = useSettings((s) => s.hydrated);
  const theme = useSettings((s) => s.theme);
  const refresh = useSettings((s) => s.refresh);
  const { token, user, ready, init, refresh: refreshUser } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'staff';
  const segments = useSegments();
  const nav = useRouter();
  const scheme = useColorScheme();

  useEffect(() => { init(); }, []);
  useEffect(() => { if (theme === 'system') refresh(); }, [scheme]);
  useEffect(() => { if (token) registerForPush(); }, [token]);

  // coming back to the app re-reads the role from the server
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refreshUser(); });
    return () => sub.remove();
  }, []);

  // tapping a push notification opens the right screen
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const d: any = r.notification.request.content.data ?? {};
      if (d.admin && d.orderId) router.push({ pathname: '/admin/order-detail', params: { id: String(d.orderId) } });
      else if (d.orderId) router.push('/orders');
      else if (d.productId) router.push(`/product/${d.productId}`);
    });
    return () => sub.remove();
  }, []);

  // who goes where: customers get the shop, admin and staff get the admin area, and nobody can open the other side
  useEffect(() => {
    if (!ready || !hydrated) return;
    const group = segments[0] as string;
    const inAuth = group === '(auth)';
    if (!token) { if (!inAuth) nav.replace('/(auth)/login'); return; }
    if (!user) return;
    if (inAuth) nav.replace(isStaff ? '/(admin)/dashboard' : '/(tabs)');
    else if (isStaff && group === '(tabs)') nav.replace('/(admin)/dashboard');
    else if (!isStaff && (group === '(admin)' || group === 'admin')) nav.replace('/(tabs)');
  }, [ready, hydrated, token, user?.role, segments]);

  if (!ready || !hydrated) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator size="large" color={C.ink} /></View>;

  return (
    <>
      <StatusBar style={C.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTintColor: C.ink, headerStyle: { backgroundColor: C.bg }, headerTitleStyle: { color: C.ink }, headerShadowVisible: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(admin)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: '' }} />
        <Stack.Screen name="review/[productId]" options={{ title: t('write_review') }} />
        <Stack.Screen name="checkout" options={{ title: t('checkout') }} />
        <Stack.Screen name="payment/[orderId]" options={{ title: 'PayHere' }} />
        <Stack.Screen name="orders" options={{ title: t('my_orders') }} />
        <Stack.Screen name="history" options={{ title: t('recently_viewed') }} />
        <Stack.Screen name="notifications" options={{ title: t('notifications') }} />
        <Stack.Screen name="edit-profile" options={{ title: t('edit_profile') }} />
        <Stack.Screen name="admin/index" options={{ title: 'Admin' }} />
        <Stack.Screen name="admin/orders" options={{ title: 'Orders' }} />
        <Stack.Screen name="admin/order-detail" options={{ title: 'Order' }} />
        <Stack.Screen name="admin/products" options={{ title: 'Products' }} />
        <Stack.Screen name="admin/product-form" options={{ title: 'Product' }} />
        <Stack.Screen name="admin/customers" options={{ title: 'Customers' }} />
        <Stack.Screen name="admin/reports" options={{ title: 'Sales reports' }} />
        <Stack.Screen name="admin/coupons" options={{ title: 'Coupons' }} />
        <Stack.Screen name="admin/categories" options={{ title: 'Categories' }} />
        <Stack.Screen name="admin/staff" options={{ title: 'Staff' }} />
      </Stack>
    </>
  );
}
