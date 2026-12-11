import { Router } from 'express';
import { pool } from '../db';
import { auth, AuthReq } from '../middleware/auth';

const r = Router();
r.use(auth);

r.get('/', async (req: AuthReq, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, h.viewed_at,
       EXISTS(SELECT 1 FROM watchlist w WHERE w.user_id = h.user_id AND w.product_id = p.id) AS is_watchlisted
     FROM view_history h JOIN products p ON p.id = h.product_id
     WHERE h.user_id = ? ORDER BY h.viewed_at DESC LIMIT 50`, [req.user!.id]);
  res.json(rows);
});

r.delete('/', async (req: AuthReq, res) => {
  await pool.query('DELETE FROM view_history WHERE user_id = ?', [req.user!.id]);
  res.json({ message: 'History cleared' });
});

r.delete('/:productId', async (req: AuthReq, res) => {
  await pool.query('DELETE FROM view_history WHERE user_id = ? AND product_id = ?', [req.user!.id, req.params.productId]);
  res.json({ message: 'Removed' });
});

export default r;
