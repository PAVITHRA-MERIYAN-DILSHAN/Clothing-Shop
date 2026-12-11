import crypto from 'crypto';
import { HttpError } from './http';

const md5 = (s: string) => crypto.createHash('md5').update(s).digest('hex').toUpperCase();
const sandbox = () => process.env.PAYHERE_SANDBOX !== 'false';

export const checkoutUrl = () =>
  sandbox() ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';

// hash sent with the checkout form
export function checkoutHash(orderId: string, amount: string, currency = 'LKR') {
  const id = process.env.PAYHERE_MERCHANT_ID!;
  const secret = process.env.PAYHERE_MERCHANT_SECRET!;
  return md5(id + orderId + amount + currency + md5(secret));
}

// md5sig sent back to notify_url
export function notifySig(orderId: string, amount: string, currency: string, statusCode: string) {
  const id = process.env.PAYHERE_MERCHANT_ID!;
  const secret = process.env.PAYHERE_MERCHANT_SECRET!;
  return md5(id + orderId + amount + currency + statusCode + md5(secret));
}

// PayHere Merchant API: OAuth token, then refund. Needs PAYHERE_APP_ID / PAYHERE_APP_SECRET.
export async function payhereRefund(paymentId: string, description: string) {
  const appId = process.env.PAYHERE_APP_ID;
  const appSecret = process.env.PAYHERE_APP_SECRET;
  if (!appId || !appSecret)
    throw new HttpError(400, 'PAYHERE_APP_ID and PAYHERE_APP_SECRET are not set. Refund in the PayHere dashboard, then use "Mark as refunded".');
  if (!paymentId) throw new HttpError(400, 'This order has no PayHere payment id');

  const base = sandbox() ? 'https://sandbox.payhere.lk' : 'https://www.payhere.lk';
  const tokRes = await fetch(`${base}/merchant/v1/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${appId}:${appSecret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const tok: any = await tokRes.json().catch(() => ({}));
  if (!tok.access_token) throw new HttpError(502, 'Could not log in to the PayHere API. Check the app id and secret.');

  const res = await fetch(`${base}/merchant/v1/payment/refund`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ payment_id: paymentId, description }),
  });
  const j: any = await res.json().catch(() => ({}));
  if (j.status !== 1) throw new HttpError(400, j.msg || 'PayHere did not accept the refund');
}
