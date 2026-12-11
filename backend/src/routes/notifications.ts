import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, AuthReq } from '../middleware/auth';

const r = Router();
r.use(auth);

r.get('/', async (req: AuthReq, res) => {
  const [rows] = await pool.query('SELECT id, title, body, data, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50', [req.user!.id]);
  res.json(rows);
});

r.get('/unread', async (req: AuthReq, res) => {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [req.user!.id]);
  res.json({ count: rows[0].n });
});

r.put('/read-all', async (req: AuthReq, res) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user!.id]);
  res.json({ ok: true });
});

r.put('/:id/read', async (req: AuthReq, res) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
  res.json({ ok: true });
});

export default r;
