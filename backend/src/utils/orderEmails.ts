import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { sendOrderConfirmationEmail } from './mailer';

export async function sendConfirmationForOrder(orderId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT o.*, u.name AS customer_name, u.email AS customer_email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?',
    [orderId]);
  if (!rows.length) throw new Error('Order not found');
  const [items] = await pool.query<RowDataPacket[]>(
    'SELECT name, price, size, color, qty FROM order_items WHERE order_id = ?', [orderId]);
  await sendOrderConfirmationEmail(rows[0].customer_email, rows[0].customer_name, rows[0] as any, items as any);
}
