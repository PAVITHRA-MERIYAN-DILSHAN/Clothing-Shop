import React from 'react';
import { Text, View } from 'react-native';
import { orderLabel } from '../lib/orderStatus';
import { useT } from '../lib/i18n';
import { useS } from '../lib/hooks';

export default function StatusBadge({ order }: { order: { status: string; delivery_status?: string; refund_status?: string } }) {
  useS(() => 0);
  const t = useT();
  const { key, color } = orderLabel(order);
  return (
    <View style={{ backgroundColor: color + '26', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{t(key)}</Text>
    </View>
  );
}
