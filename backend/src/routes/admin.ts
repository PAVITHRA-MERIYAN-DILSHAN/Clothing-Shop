import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, adminOnly, staffOnly, AuthReq } from '../middleware/auth';
import { addEvent } from '../utils/events';
import { HttpError } from '../utils/http';
import { fileLink } from '../utils/links';
import { sendOrderStatusEmail } from '../utils/mailer';
import { cancelOrder } from '../utils/orderOps';
import { sendConfirmationForOrder } from '../utils/orderEmails';
import { payhereRefund } from '../utils/payhere';
import { notifyUser } from '../utils/push';

const r = Router();
r.use(auth, staffOnly); // admin and staff. Only staff accounts and PayHere refunds are admin-only (see adminOnly below)

const q = async (sql: string, params: any[] = []) => (await pool.query<RowDataPacket[]>(sql, params))[0];

async function loadOrder(id: number | string): Promise<any | null> {
  const rows = await q(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`, [id]);
  if (!rows.length) return null;
  const items = await q('SELECT * FROM order_items WHERE order_id = ?', [id]);
  const events = await q('SELECT code, note, created_at FROM order_events WHERE order_id = ? ORDER BY id', [id]);
  return { ...rows[0], items, events };
}
const need = async (id: string) => {
  const o = await loadOrder(id);
  if (!o) throw new HttpError(404, 'Order not found');
  return o;
};

// ================= ORDERS (admin + staff) =================
r.get('/orders', async (req, res) => {
  const f = req.query as Record<string, string>;
  const where: string[] = [];
  const params: any[] = [];
  if (f.status) { where.push('o.status = ?'); params.push(f.status); }
  if (f.delivery) { where.push('o.delivery_status = ?'); params.push(f.delivery); }
  if (f.refund) { where.push('o.refund_status = ?'); params.push(f.refund); }
  if (f.search) {
    where.push('(o.id = ? OR u.name LIKE ? OR u.email LIKE ?)');
    params.push(Number(f.search) || 0, `%${f.search}%`, `%${f.search}%`);
  }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, Number(f.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(f.limit) || 20));

  const [{ total }] = await q(`SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${w}`, params);
  const orders = await q(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id ${w}
     ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  const items = orders.length ? await q('SELECT * FROM order_items WHERE order_id IN (?)', [orders.map((o) => o.id)]) : [];
  res.json({
    items: orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) })),
    total, page, pages: Math.max(1, Math.ceil(total / limit)),
  });
});

r.get('/orders/:id', async (req, res) => res.json(await need(req.params.id)));

r.put('/orders/:id/status', async (req, res) => {
  const { delivery_status } = req.body || {};
  const o = await need(req.params.id);
  if (!['processing', 'shipped', 'delivered'].includes(delivery_status)) throw new HttpError(400, 'Invalid delivery status');
  if (o.status !== 'paid') throw new HttpError(400, 'Only paid orders can be shipped');
  if (o.delivery_status !== delivery_status) {
    await pool.query('UPDATE orders SET delivery_status = ? WHERE id = ?', [delivery_status, o.id]);
    if (delivery_status !== 'processing') {
      await addEvent(o.id, delivery_status);
      sendOrderStatusEmail(o.customer_email, o.customer_name, o.id, delivery_status).catch((e) => console.error('Status email failed', e));
      notifyUser(o.user_id, delivery_status === 'shipped' ? 'Your order is on its way' : 'Your order was delivered',
        delivery_status === 'shipped' ? `Order #${o.id} has been shipped.` : `Order #${o.id} was delivered. Tell us what you think!`, { orderId: o.id });
    }
  }
  res.json(await loadOrder(o.id));
});

// cancel an unpaid order, or a paid one that is not delivered yet (stock goes back, refund becomes pending)
r.post('/orders/:id/cancel', async (req, res) => {
  const o = await need(req.params.id);
  await cancelOrder(o, String(req.body?.reason || 'Cancelled by the shop').slice(0, 200), true);
  res.json(await loadOrder(o.id));
});

r.post('/orders/:id/refund', adminOnly, async (req, res) => {
  const o = await need(req.params.id);
  if (o.status !== 'cancelled' || o.refund_status !== 'pending') throw new HttpError(400, 'This order has no pending refund');
  if (!req.body?.manual) await payhereRefund(o.payhere_payment_id, `Refund for order #${o.id}`);
  await pool.query('UPDATE orders SET refund_status = "refunded" WHERE id = ?', [o.id]);
  await addEvent(o.id, 'refunded', req.body?.manual ? 'Refunded manually' : 'Refunded via PayHere');
  sendOrderStatusEmail(o.customer_email, o.customer_name, o.id, 'refunded').catch((e) => console.error(e));
  notifyUser(o.user_id, 'Refund sent', `Order #${o.id} was refunded.`, { orderId: o.id });
  res.json(await loadOrder(o.id));
});

r.post('/orders/:id/resend-email', async (req, res) => {
  const o = await need(req.params.id);
  if (o.status !== 'paid') throw new HttpError(400, 'Only paid orders have a confirmation email');
  await sendConfirmationForOrder(o.id);
  res.json({ message: 'Confirmation email sent' });
});

r.get('/orders/:id/invoice-link', async (req: AuthReq, res) => {
  const o = await need(req.params.id);
  if (o.status === 'pending' || o.status === 'failed') throw new HttpError(400, 'No invoice for an unpaid order');
  res.json({ url: fileLink(req, `invoice/${o.id}`, { purpose: 'invoice', orderId: o.id }) });
});

r.get('/stats', async (_req, res) => {
  const [rev] = await q(`SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS paid_orders FROM orders WHERE status = 'paid'`);
  const [today] = await q(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status = 'paid' THEN total END),0) AS revenue
     FROM orders WHERE DATE(created_at) = CURDATE()`);
  const [toShip] = await q(`SELECT COUNT(*) AS n FROM orders WHERE status = 'paid' AND delivery_status = 'processing'`);
  const [refunds] = await q(`SELECT COUNT(*) AS n FROM orders WHERE refund_status = 'pending'`);
  const byStatus = await q('SELECT status, COUNT(*) AS n FROM orders GROUP BY status');
  const [customers] = await q(`SELECT COUNT(*) AS n FROM users WHERE role = 'user' AND is_verified = 1`);
  const [products] = await q('SELECT COUNT(*) AS n FROM products');
  const lowStock = await q('SELECT id, name, stock FROM products WHERE stock <= 5 ORDER BY stock ASC, name LIMIT 10');
  const top = await q(
    `SELECT i.product_id, i.name, SUM(i.qty) AS sold
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status = 'paid' GROUP BY i.product_id, i.name ORDER BY sold DESC LIMIT 5`);
  const days = await q(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, SUM(total) AS revenue
     FROM orders WHERE status = 'paid' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY d`);

  const map = new Map(days.map((x) => [x.d, Number(x.revenue)]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const key = dt.toLocaleDateString('en-CA');
    return { date: key, label: dt.toLocaleDateString('en-US', { weekday: 'short' }), revenue: map.get(key) ?? 0 };
  });

  res.json({
    revenue: rev.revenue, paidOrders: rev.paid_orders,
    today: { orders: today.orders, revenue: today.revenue },
    toShip: toShip.n, refundsPending: refunds.n,
    byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s.n])),
    customers: customers.n, products: products.n,
    lowStock, topProducts: top, week,
  });
});

// ================= CUSTOMERS =================
r.get('/customers', async (req, res) => {
  const f = req.query as Record<string, string>;
  const params: any[] = [];
  let w = `WHERE u.role = 'user' AND u.is_verified = 1`;
  if (f.search) { w += ' AND (u.name LIKE ? OR u.email LIKE ?)'; params.push(`%${f.search}%`, `%${f.search}%`); }
  const page = Math.max(1, Number(f.page) || 1);
  const limit = 20;
  const [{ total }] = await q(`SELECT COUNT(*) AS total FROM users u ${w}`, params);
  const items = await q(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at, COUNT(o.id) AS orders,
       COALESCE(SUM(CASE WHEN o.status = 'paid' THEN o.total END), 0) AS spent
     FROM users u LEFT JOIN orders o ON o.user_id = u.id ${w}
     GROUP BY u.id ORDER BY spent DESC, u.created_at DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// ================= REPORTS =================
r.get('/reports/monthly', async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const sales = await q(
    `SELECT MONTH(created_at) AS m, SUM(total) AS revenue, COUNT(*) AS orders
     FROM orders WHERE status = 'paid' AND YEAR(created_at) = ? GROUP BY m`, [year]);
  const units = await q(
    `SELECT MONTH(o.created_at) AS m, SUM(i.qty) AS units
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status = 'paid' AND YEAR(o.created_at) = ? GROUP BY m`, [year]);
  const months = Array.from({ length: 12 }, (_, i) => {
    const s = sales.find((x) => x.m === i + 1);
    const u = units.find((x) => x.m === i + 1);
    return { month: i + 1, revenue: Number(s?.revenue ?? 0), orders: Number(s?.orders ?? 0), units: Number(u?.units ?? 0) };
  });
  res.json({
    year, months,
    totals: { revenue: months.reduce((n, m) => n + m.revenue, 0), orders: months.reduce((n, m) => n + m.orders, 0), units: months.reduce((n, m) => n + m.units, 0) },
  });
});

r.get('/reports/link', async (req: AuthReq, res) => {
  const type = String(req.query.type);
  if (!['orders', 'customers'].includes(type)) throw new HttpError(400, 'Unknown export');
  const year = Number(req.query.year) || new Date().getFullYear();
  res.json({ url: fileLink(req, `csv/${type}`, { purpose: 'csv', type, year }) });
});

// ================= COUPONS =================
r.get('/coupons', async (_req, res) => res.json(await q('SELECT * FROM coupons ORDER BY code')));

r.post('/coupons', async (req, res) => {
  const b = req.body || {};
  const code = String(b.code || '').trim().toUpperCase();
  const value = Number(b.value);
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new HttpError(400, 'Code: 3 to 20 letters or numbers');
  if (!['percent', 'fixed'].includes(b.type)) throw new HttpError(400, 'Type must be percent or fixed');
  if (!(value > 0) || (b.type === 'percent' && value > 100)) throw new HttpError(400, 'Enter a valid value');
  const expires = b.expires_at ? new Date(b.expires_at) : null;
  if (expires && isNaN(expires.getTime())) throw new HttpError(400, 'Expiry must look like 2026-12-31');
  await pool.query(
    `INSERT INTO coupons (code, type, value, min_order, max_uses, expires_at, active) VALUES (?,?,?,?,?,?,1)
     ON DUPLICATE KEY UPDATE type = VALUES(type), value = VALUES(value), min_order = VALUES(min_order),
       max_uses = VALUES(max_uses), expires_at = VALUES(expires_at)`,
    [code, b.type, value, Number(b.min_order) || 0, b.max_uses ? Number(b.max_uses) : null, expires]);
  res.status(201).json({ code });
});

r.put('/coupons/:code/toggle', async (req, res) => {
  await pool.query('UPDATE coupons SET active = 1 - active WHERE code = ?', [req.params.code]);
  res.json({ ok: true });
});
r.delete('/coupons/:code', async (req, res) => {
  await pool.query('DELETE FROM coupons WHERE code = ?', [req.params.code]);
  res.json({ ok: true });
});

// ================= STAFF =================
r.get('/staff', adminOnly, async (_req, res) =>
  res.json(await q(`SELECT id, name, email, created_at FROM users WHERE role = 'staff' ORDER BY name`)));

r.post('/staff', adminOnly, async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email');
  const existing = await q('SELECT id, role FROM users WHERE email = ?', [email]);
  if (existing.length) {
    if (existing[0].role === 'admin') throw new HttpError(400, 'That user is an admin already');
    await pool.query(`UPDATE users SET role = 'staff', is_verified = 1 WHERE id = ?`, [existing[0].id]);
    return res.json({ promoted: true });
  }
  const { name, password } = req.body || {};
  if (!name || !password || String(password).length < 6) throw new HttpError(400, 'Name and a password of 6+ characters are needed for a new staff account');
  await pool.query(`INSERT INTO users (name, email, password_hash, role, is_verified) VALUES (?,?,?,'staff',1)`,
    [name, email, await bcrypt.hash(String(password), 10)]);
  res.status(201).json({ created: true });
});

r.delete('/staff/:id', adminOnly, async (req, res) => {
  await pool.query(`UPDATE users SET role = 'user' WHERE id = ? AND role = 'staff'`, [req.params.id]);
  res.json({ ok: true });
});

export default r;
