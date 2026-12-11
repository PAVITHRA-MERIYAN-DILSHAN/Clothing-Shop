import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../../constants/theme';
import { useSettings } from '../../store/settingsStore';

// tabs for admin and staff
export default function AdminTabs() {
  useSettings((s) => s.rev);
  const icon = (on: keyof typeof Ionicons.glyphMap, off: keyof typeof Ionicons.glyphMap) =>
    ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={color} />;

  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: C.accent, tabBarInactiveTintColor: C.muted,
      tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
      headerStyle: { backgroundColor: C.bg }, headerTintColor: C.ink, headerTitleStyle: { color: C.ink }, headerShadowVisible: false,
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} />
      <Tabs.Screen name="manage-orders" options={{ title: 'Orders', tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen name="manage-products" options={{ title: 'Products', tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen name="new-product" options={{ title: 'Add product', tabBarIcon: icon('add-circle', 'add-circle-outline') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
