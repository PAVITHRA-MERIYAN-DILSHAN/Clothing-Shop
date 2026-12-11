import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../../constants/theme';
import { useCart } from '../../store/cartStore';
import { useSettings } from '../../store/settingsStore';
import { useT } from '../../lib/i18n';

export default function TabsLayout() {
  useSettings((s) => s.rev);
  const t = useT();
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const icon = (on: keyof typeof Ionicons.glyphMap, off: keyof typeof Ionicons.glyphMap) =>
    ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={color} />;

  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: C.accent, tabBarInactiveTintColor: C.muted,
      tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
      headerStyle: { backgroundColor: C.bg }, headerTintColor: C.ink, headerTitleStyle: { color: C.ink }, headerShadowVisible: false,
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: t('tab_home'), headerShown: false, tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="search" options={{ title: t('tab_search'), tabBarIcon: icon('search', 'search-outline') }} />
      <Tabs.Screen name="watchlist" options={{ title: t('tab_watchlist'), tabBarIcon: icon('heart', 'heart-outline') }} />
      <Tabs.Screen name="cart" options={{ title: t('tab_cart'), tabBarBadge: count || undefined, tabBarIcon: icon('bag', 'bag-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab_profile'), tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
