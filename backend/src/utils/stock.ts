import { RowDataPacket } from 'mysql2';
import { pool } from '../db';

export const syncProductStock = (productId: number) =>
  pool.query(
    'UPDATE products SET stock = (SELECT COALESCE(SUM(stock),0) FROM product_variants WHERE product_id = ?) WHERE id = ?',
    [productId, productId]);

// sign = -1 takes stock when an order is paid, +1 puts it back when a paid order is cancelled
export async function adjustStock(orderId: number, sign: 1 | -1) {
  const [items] = await pool.query<RowDataPacket[]>(
    'SELECT product_id, size, color, qty FROM order_items WHERE order_id = ? AND product_id IS NOT NULL', [orderId]);
  for (const i of items) {
    const [v]: any = await pool.query(
      'UPDATE product_variants SET stock = GREATEST(stock + ?, 0) WHERE product_id = ? AND size = ? AND color = ?',
      [sign * i.qty, i.product_id, i.size ?? '', i.color ?? '']);
    if (v.affectedRows) await syncProductStock(i.product_id);
    else await pool.query('UPDATE products SET stock = GREATEST(stock + ?, 0) WHERE id = ?', [sign * i.qty, i.product_id]);
  }
}
