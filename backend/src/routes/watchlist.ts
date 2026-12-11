import { Router } from 'express';
import { pool } from '../db';
import { auth, AuthReq } from '../middleware/auth';

const r = Router();
r.use(auth);

r.get('/', async (req: AuthReq, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, 1 AS is_watchlisted FROM watchlist w
     JOIN products p ON p.id = w.product_id
     WHERE w.user_id = ? ORDER BY w.created_at DESC`, [req.user!.id]);
  res.json(rows);
});

r.post('/toggle/:productId', async (req: AuthReq, res) => {
  const uid = req.user!.id;
  const pid = Number(req.params.productId);
  const [del]: any = await pool.query('DELETE FROM watchlist WHERE user_id = ? AND product_id = ?', [uid, pid]);
  if (del.affectedRows) return res.json({ watchlisted: false });
  await pool.query('INSERT INTO watchlist (user_id, product_id) VALUES (?, ?)', [uid, pid]);
  res.json({ watchlisted: true });
});

export default r;
