import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, optionalAuth, AuthReq } from '../middleware/auth';
import { checkoutHash, checkoutUrl, notifySig } from '../utils/payhere';
import { sendConfirmationForOrder } from '../utils/orderEmails';
import { adjustStock } from '../utils/stock';
import { addEvent } from '../utils/events';
import { notifyStaff, notifyUser } from '../utils/push';

const r = Router();
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const page = (msg: string) =>
  `<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
   <body style="font-family:Arial;text-align:center;padding:60px 20px"><h2>${msg}</h2></body></html>`;

// Web: a browser page cannot add an Authorization header when it navigates, so the web app first asks for
// a short lived link (10-15 min) that carries the user and the order, and where to come back to.
r.post('/link/:orderId', auth, async (req: AuthReq, res) => {
  let web: string | undefined;
  try { const u = new URL(String(req.body?.origin ?? '')); if (/^https?:$/.test(u.protocol)) web = u.origin; } catch {}
  const t = jwt.sign({ pay: String(req.params.orderId), uid: req.user!.id, web }, process.env.JWT_SECRET!, { expiresIn: '15m' });
  res.json({ url: `${req.protocol}://${req.get('host')}/api/payments/checkout/${req.params.orderId}?t=${encodeURIComponent(t)}` });
});

// The phone app opens this URL inside a WebView (with Authorization header), the web app opens it with ?t=.
// It auto-posts the form to PayHere.
r.get('/checkout/:orderId', optionalAuth, async (req: AuthReq, res) => {
  let uid = req.user?.id;
  let web: string | undefined;
  if (!uid && typeof req.query.t === 'string') {
    try {
      const p = jwt.verify(req.query.t, process.env.JWT_SECRET!) as any;
      if (p.pay === String(req.params.orderId) && p.uid) { uid = Number(p.uid); web = p.web; }
    } catch {}
  }
  if (!uid) return res.status(401).send(page('Please log in again'));
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT o.*, u.name, u.email FROM orders o JOIN users u ON u.id = o.user_id
     WHERE o.id = ? AND o.user_id = ?`, [req.params.orderId, uid]);
  if (!rows.length) return res.status(404).send(page('Order not found'));
  const o = rows[0];
  if (o.status !== 'pending') return res.status(400).send(page('This order is already ' + o.status));

  const amount = Number(o.total).toFixed(2);
  const base = process.env.PUBLIC_URL;
  // web only: a signed note of where to send the browser back to (so /return can never redirect anywhere else)
  const back = web ? '?r=' + encodeURIComponent(jwt.sign({ web }, process.env.JWT_SECRET!, { expiresIn: '3h' })) : '';
  const [first, ...rest] = String(o.name).split(' ');
  const fields: Record<string, string> = {
    merchant_id: process.env.PAYHERE_MERCHANT_ID!,
    return_url: `${base}/api/payments/return${back}`,
    cancel_url: `${base}/api/payments/cancel${back}`,
    notify_url: `${base}/api/payments/notify`,
    order_id: String(o.id),
    items: `PMClothing order #${o.id}`,
    currency: 'LKR',
    amount,
    first_name: first || 'Customer',
    last_name: rest.join(' ') || '-',
    email: o.email,
    phone: o.phone,
    address: o.shipping_address,
    city: 'Colombo',
    country: 'Sri Lanka',
    hash: checkoutHash(String(o.id), amount),
  };
  const inputs = Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('');
  res.send(`<html><body onload="document.forms[0].submit()">
    <p style="font-family:Arial;text-align:center;padding:40px">Opening PayHere...</p>
    <form method="post" action="${checkoutUrl()}">${inputs}</form></body></html>`);
});

// PayHere server -> our server (needs a public URL, use ngrok in dev)
r.post('/notify', async (req, res) => {
  const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id } = req.body || {};
  if (merchant_id !== process.env.PAYHERE_MERCHANT_ID) return res.sendStatus(400);
  if (notifySig(order_id, payhere_amount, payhere_currency, status_code) !== String(md5sig).toUpperCase())
    return res.sendStatus(400);

  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM orders WHERE id = ?', [order_id]);
  if (!rows.length) return res.sendStatus(404);
  const order = rows[0];

  if (String(status_code) === '2') {
    if (order.status !== 'paid' && Number(payhere_amount) >= Number(order.total)) {
      await pool.query('UPDATE orders SET status = "paid", payhere_payment_id = ? WHERE id = ?', [payment_id, order.id]);
      await adjustStock(order.id, -1);
      if (order.coupon_code) await pool.query('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?', [order.coupon_code]);
      await addEvent(order.id, 'paid');
      // never let an email or push problem break the PayHere callback
      sendConfirmationForOrder(order.id).catch((e) => console.error('Confirmation email failed', e));
      notifyUser(order.user_id, 'Payment received', `Order #${order.id} is confirmed. Thank you!`, { orderId: order.id });
      notifyStaff('New order', `Order #${order.id} was paid (LKR ${Number(order.total).toLocaleString('en-LK')}).`, { orderId: order.id, admin: true });
    }
  } else if (String(status_code) === '-1') {
    if (order.status === 'pending') { await pool.query('UPDATE orders SET status = "cancelled" WHERE id = ?', [order.id]); await addEvent(order.id, 'cancelled', 'Payment cancelled'); }
  } else if (String(status_code) === '-2') {
    if (order.status === 'pending') await pool.query('UPDATE orders SET status = "failed" WHERE id = ?', [order.id]);
  }
  res.sendStatus(200);
});

// the phone WebView watches for these two URLs; in a browser they send the person back to the web app
const webBack = (q: any): string | null => {
  try { const p = jwt.verify(String(q.r), process.env.JWT_SECRET!) as any; return typeof p.web === 'string' ? p.web : null; } catch { return null; }
};
r.get('/return', (req, res) => {
  const w = webBack(req.query);
  if (w) return res.redirect(`${w}/orders?paid=1`);
  res.send(page('Payment received. You can go back to the app.'));
});
r.get('/cancel', (req, res) => {
  const w = webBack(req.query);
  if (w) return res.redirect(`${w}/orders`);
  res.send(page('Payment cancelled.'));
});

export default r;
