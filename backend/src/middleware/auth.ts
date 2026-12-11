import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';

export interface AuthReq extends Request {
  user?: { id: number; role: string };
}

function tokenUserId(req: Request): number | null {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return null;
  try {
    const p = jwt.verify(h.slice(7), process.env.JWT_SECRET!) as any;
    return p.id ? Number(p.id) : null; // file-link tokens have no id
  } catch {
    return null;
  }
}

// The role always comes from the database (cached for 5 seconds), never from the token.
// So changing a role in the database works at once, no new login needed, and deleted users are locked out.
const cache = new Map<number, { role: string; exp: number }>();
async function roleOf(id: number): Promise<string | null> {
  const hit = cache.get(id);
  if (hit && hit.exp > Date.now()) return hit.role;
  const [rows] = await pool.query<RowDataPacket[]>('SELECT role FROM users WHERE id = ?', [id]);
  if (!rows.length) { cache.delete(id); return null; }
  cache.set(id, { role: rows[0].role, exp: Date.now() + 5000 });
  return rows[0].role;
}

export const auth = async (req: AuthReq, res: Response, next: NextFunction) => {
  const id = tokenUserId(req);
  const role = id ? await roleOf(id) : null;
  if (!id || !role) return res.status(401).json({ message: 'Please log in again' });
  req.user = { id, role };
  next();
};

export const optionalAuth = async (req: AuthReq, _res: Response, next: NextFunction) => {
  const id = tokenUserId(req);
  const role = id ? await roleOf(id) : null;
  if (id && role) req.user = { id, role };
  next();
};

// admin only
export const adminOnly = (req: AuthReq, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  next();
};

// admin or staff
export const staffOnly = (req: AuthReq, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin' && req.user?.role !== 'staff') return res.status(403).json({ message: 'Staff access only' });
  next();
};
