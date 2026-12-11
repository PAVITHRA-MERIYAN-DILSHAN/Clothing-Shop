import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, AuthReq } from '../middleware/auth';
import { addEvent } from '../utils/events';
import { HttpError } from '../utils/http';
import { fileLink } from '../utils/links';
import { cancelOrder } from '../utils/orderOps';
import { districts, FREE_OVER, priceCart } from '../utils/pricing';

const r = Router();
r.use(auth);

r.get('/delivery-info', (_req, res) => res.json({ districts: districts(), freeOver: FREE_OVER() }));

// price preview used by the checkout screen (items + district + coupon)
r.post('/quote', async (req, res) => {
  const { items, district, coupon } = req.body || {};
  const { lines, ...totals } = await priceCart(items, district, coupon);
  res.json(totals);
});

r.post('/', async (req: AuthReq, res) => {
  const { items, shippingAddress, phone, district, coupon } = req.body || {};
  if (!shippingAddress || !phone) throw new HttpError(400, 'Address and phone are required');
  const price = await priceCart(items, district, coupon);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [o]: any = await conn.query(
      `INSERT INTO orders (user_id, subtotal, discount, delivery_fee, total, coupon_code, district, shipping_address, phone)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [req.user!.id, price.subtotal, price.discount, price.deliveryFee, price.total, price.coupon, price.district, shippingAddress, phone]);
    await conn.query(
      'INSERT INTO order_items (order_id, product_id, name, price, size, color, qty) VALUES ?',
      [price.lines.map((l) => [o.insertId, ...l])]);
    await conn.query('INSERT INTO order_events (order_id, code) VALUES (?, "placed")', [o.insertId]);
    await conn.commit();
    res.status(201).json({ orderId: o.insertId, total: price.total });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

r.get('/', async (req: AuthReq, res) => {
  const [orders] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.user!.id]);
  if (!orders.length) return res.json([]);
  const ids = orders.map((o) => o.id);
  const [items] = await pool.query<RowDataPacket[]>('SELECT * FROM order_items WHERE order_id IN (?)', [ids]);
  const [events] = await pool.query<RowDataPacket[]>('SELECT order_id, code, note, created_at FROM order_events WHERE order_id IN (?) ORDER BY id', [ids]);
  res.json(orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id),
    events: events.filter((e) => e.order_id === o.id),
  })));
});

async function mine(req: AuthReq) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
  if (!rows.length) throw new HttpError(404, 'Order not found');
  return rows[0];
}

r.post('/:id/cancel', async (req: AuthReq, res) => {
  const order = await mine(req);
  const result = await cancelOrder(order, String(req.body?.reason || '').slice(0, 200) || null, false);
  res.json({ result });
});

r.get('/:id/invoice-link', async (req: AuthReq, res) => {
  const o = await mine(req);
  if (o.status === 'pending' || o.status === 'failed') throw new HttpError(400, 'No invoice for an unpaid order');
  res.json({ url: fileLink(req, `invoice/${o.id}`, { purpose: 'invoice', orderId: o.id }) });
});

export default r;
