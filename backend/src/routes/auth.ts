import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, AuthReq } from '../middleware/auth';
import { sendPasswordResetEmail, sendVerificationEmail } from '../utils/mailer';

const r = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const token = (u: any) =>
  jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });

const publicUser = (u: any) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone,
  address: u.address, avatar_url: u.avatar_url, role: u.role,
});

async function issueCode(userId: number, email: string, name: string) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = await bcrypt.hash(code, 8);
  await pool.query('DELETE FROM email_verifications WHERE user_id = ?', [userId]);
  await pool.query(
    'INSERT INTO email_verifications (user_id, code_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))',
    [userId, hash]
  );
  await sendVerificationEmail(email, name, code);
}

// 1) Sign up -> sends 6 digit code
r.post('/signup', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email' });
  if (String(password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

  const mail = String(email).toLowerCase().trim();
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [mail]);
  const hash = await bcrypt.hash(password, 10);
  let userId: number;

  if (rows.length) {
    if (rows[0].is_verified) return res.status(409).json({ message: 'This email is already registered' });
    userId = rows[0].id; // unverified before -> update & resend
    await pool.query('UPDATE users SET name = ?, password_hash = ? WHERE id = ?', [name, hash, userId]);
  } else {
    const [ins]: any = await pool.query('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)', [name, mail, hash]);
    userId = ins.insertId;
  }
  await issueCode(userId, mail, name);
  res.status(201).json({ message: 'Verification code sent', email: mail });
});

// 2) Verify code -> returns JWT
r.post('/verify', async (req, res) => {
  const { email, code } = req.body || {};
  if (!email || !code) return res.status(400).json({ message: 'Email and code are required' });

  const [users] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [String(email).toLowerCase().trim()]);
  if (!users.length) return res.status(404).json({ message: 'Account not found' });
  const user = users[0];
  if (user.is_verified) return res.json({ token: token(user), user: publicUser(user) });

  const [vs] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM email_verifications WHERE user_id = ? AND expires_at > NOW()', [user.id]);
  if (!vs.length) return res.status(400).json({ message: 'Code expired. Request a new one.' });
  const v = vs[0];
  if (v.attempts >= 5) return res.status(429).json({ message: 'Too many attempts. Request a new code.' });

  const ok = await bcrypt.compare(String(code), v.code_hash);
  if (!ok) {
    await pool.query('UPDATE email_verifications SET attempts = attempts + 1 WHERE id = ?', [v.id]);
    return res.status(400).json({ message: 'Wrong code' });
  }
  await pool.query('UPDATE users SET is_verified = 1 WHERE id = ?', [user.id]);
  await pool.query('DELETE FROM email_verifications WHERE user_id = ?', [user.id]);
  res.json({ token: token(user), user: publicUser(user) });
});

// 3) Resend code
r.post('/resend', async (req, res) => {
  const { email } = req.body || {};
  const [users] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [String(email || '').toLowerCase().trim()]);
  if (!users.length || users[0].is_verified) return res.status(400).json({ message: 'Nothing to verify for this email' });
  await issueCode(users[0].id, users[0].email, users[0].name);
  res.json({ message: 'New code sent' });
});

r.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const [users] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [String(email || '').toLowerCase().trim()]);
  if (!users.length || !(await bcrypt.compare(String(password || ''), users[0].password_hash)))
    return res.status(401).json({ message: 'Wrong email or password' });
  const u = users[0];
  if (!u.is_verified) {
    await issueCode(u.id, u.email, u.name);
    return res.status(403).json({ code: 'NOT_VERIFIED', message: 'Verify your email first. We sent a new code.', email: u.email });
  }
  res.json({ token: token(u), user: publicUser(u) });
});

r.get('/me', auth, async (req: AuthReq, res) => {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE id = ?', [req.user!.id]);
  if (!rows.length) return res.status(404).json({ message: 'User not found' });
  res.json(publicUser(rows[0]));
});

r.put('/me', auth, async (req: AuthReq, res) => {
  const { name, phone, address, avatar_url } = req.body || {};
  if (!name) return res.status(400).json({ message: 'Name is required' });
  await pool.query('UPDATE users SET name=?, phone=?, address=?, avatar_url=? WHERE id=?',
    [name, phone || null, address || null, avatar_url || null, req.user!.id]);
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE id = ?', [req.user!.id]);
  res.json(publicUser(rows[0]));
});

r.put('/me/password', auth, async (req: AuthReq, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE id = ?', [req.user!.id]);
  if (!(await bcrypt.compare(String(currentPassword || ''), rows[0].password_hash)))
    return res.status(400).json({ message: 'Current password is wrong' });
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(newPassword, 10), req.user!.id]);
  res.json({ message: 'Password changed' });
});

// ---------- forgot password ----------
r.post('/forgot', async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const [users] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [email]);
  if (users.length && users[0].is_verified) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await pool.query(
      `REPLACE INTO password_resets (user_id, code_hash, attempts, expires_at)
       VALUES (?, ?, 0, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`, [users[0].id, await bcrypt.hash(code, 8)]);
    await sendPasswordResetEmail(users[0].email, users[0].name, code);
  }
  // same answer whether the email exists or not
  res.json({ message: 'If that email is registered, a code is on its way' });
});

r.post('/reset', async (req, res) => {
  const { email, code, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const [users] = await pool.query<RowDataPacket[]>('SELECT * FROM users WHERE email = ?', [String(email || '').toLowerCase().trim()]);
  if (!users.length) return res.status(400).json({ message: 'Wrong code' });
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM password_resets WHERE user_id = ? AND expires_at > NOW()', [users[0].id]);
  if (!rows.length) return res.status(400).json({ message: 'Code expired. Request a new one.' });
  if (rows[0].attempts >= 5) return res.status(429).json({ message: 'Too many attempts. Request a new code.' });
  if (!(await bcrypt.compare(String(code || ''), rows[0].code_hash))) {
    await pool.query('UPDATE password_resets SET attempts = attempts + 1 WHERE user_id = ?', [users[0].id]);
    return res.status(400).json({ message: 'Wrong code' });
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(newPassword, 10), users[0].id]);
  await pool.query('DELETE FROM password_resets WHERE user_id = ?', [users[0].id]);
  res.json({ message: 'Password changed' });
});

// ---------- push token of this phone ----------
r.put('/push-token', auth, async (req: AuthReq, res) => {
  const t = String(req.body?.token || '');
  if (!t) return res.status(400).json({ message: 'Token required' });
  await pool.query('UPDATE users SET push_token = NULL WHERE push_token = ? AND id <> ?', [t, req.user!.id]);
  await pool.query('UPDATE users SET push_token = ? WHERE id = ?', [t, req.user!.id]);
  res.json({ ok: true });
});
r.delete('/push-token', auth, async (req: AuthReq, res) => {
  await pool.query('UPDATE users SET push_token = NULL WHERE id = ?', [req.user!.id]);
  res.json({ ok: true });
});

export default r;
