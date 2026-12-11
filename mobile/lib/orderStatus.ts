import { C } from '../constants/theme';

export function orderLabel(o: { status: string; delivery_status?: string; refund_status?: string }) {
  if (o.status === 'paid') {
    const d = o.delivery_status ?? 'processing';
    if (d === 'delivered') return { key: 'st_delivered', color: C.ok };
    if (d === 'shipped') return { key: 'st_shipped', color: C.accent };
    return { key: 'st_preparing', color: C.warn };
  }
  if (o.status === 'pending') return { key: 'st_awaiting', color: C.warn };
  if (o.status === 'failed') return { key: 'st_failed', color: C.sale };
  if (o.refund_status === 'pending') return { key: 'st_refund_pending', color: C.warn };
  if (o.refund_status === 'refunded') return { key: 'st_refunded', color: C.ok };
  return { key: 'st_cancelled', color: C.muted };
}
