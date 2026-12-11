import { pool } from '../db';

// order timeline entry: placed, paid, shipped, delivered, cancelled, refunded
export const addEvent = (orderId: number, code: string, note?: string | null) =>
  pool.query('INSERT INTO order_events (order_id, code, note) VALUES (?,?,?)', [orderId, code, note ?? null]);
