import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, optionalAuth, AuthReq } from '../middleware/auth';
import { HttpError } from '../utils/http';

const r = Router();

// only people who received the product (order delivered) may review it
const bought = async (userId: number, productId: number) => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE o.user_id = ? AND i.product_id = ? AND o.status = 'paid' AND o.delivery_status = 'delivered' LIMIT 1`,
    [userId, productId]);
  return rows.length > 0;
};

r.get('/product/:id', optionalAuth, async (req: AuthReq, res) => {
  const pid = Number(req.params.id);
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT rv.id, rv.user_id, rv.rating, rv.comment, rv.image_url, rv.created_at, SUBSTRING_INDEX(u.name, ' ', 1) AS user_name
     FROM reviews rv JOIN users u ON u.id = rv.user_id WHERE rv.product_id = ? ORDER BY rv.created_at DESC LIMIT 50`, [pid]);
  const count = items.length;
  const avg = count ? Math.round((items.reduce((n, x) => n + x.rating, 0) / count) * 10) / 10 : 0;
  const uid = req.user?.id;
  const mine = uid ? items.find((x) => x.user_id === uid) ?? null : null;
  const canReview = uid ? await bought(uid, pid) : false;
  res.json({ avg, count, items, mine, canReview });
});

r.post('/product/:id', auth, async (req: AuthReq, res) => {
  const pid = Number(req.params.id);
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Pick a rating from 1 to 5');
  if (!(await bought(req.user!.id, pid))) throw new HttpError(403, 'You can review a product after it is delivered to you');
  await pool.query(
    `INSERT INTO reviews (product_id, user_id, rating, comment, image_url) VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment), image_url = VALUES(image_url)`,
    [pid, req.user!.id, rating, String(req.body?.comment || '').slice(0, 1000) || null, req.body?.image_url || null]);
  res.status(201).json({ message: 'Review saved' });
});

r.delete('/:id', auth, async (req: AuthReq, res) => {
  const admin = req.user!.role === 'admin';
  const [del]: any = await pool.query(
    admin ? 'DELETE FROM reviews WHERE id = ?' : 'DELETE FROM reviews WHERE id = ? AND user_id = ?',
    admin ? [req.params.id] : [req.params.id, req.user!.id]);
  if (!del.affectedRows) throw new HttpError(404, 'Review not found');
  res.json({ message: 'Review deleted' });
});

export default r;
