import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { HttpError } from './http';
import { addEvent } from './events';
import { adjustStock } from './stock';
import { sendOrderStatusEmail } from './mailer';
import { notifyStaff, notifyUser } from './push';

// Cancels an order.
// unpaid  -> cancelled
// paid    -> cancelled, stock goes back, refund_status = pending (admin refunds it later)
export async function cancelOrder(order: any, reason: string | null, allowShipped: boolean) {
  const paid = order.status === 'paid';
  if (order.status !== 'pending' && !paid) throw new HttpError(400, 'This order can no longer be cancelled');
  if (paid && order.delivery_status === 'delivered') throw new HttpError(400, 'Delivered orders cannot be cancelled');
  if (paid && order.delivery_status === 'shipped' && !allowShipped)
    throw new HttpError(400, 'This order is already shipped. Contact the shop to cancel it.');

  if (paid) await adjustStock(order.id, 1);
  await pool.query(
    'UPDATE orders SET status = "cancelled", refund_status = ?, cancel_reason = ? WHERE id = ?',
    [paid ? 'pending' : 'none', reason, order.id]);
  await addEvent(order.id, 'cancelled', reason);

  const [users] = await pool.query<RowDataPacket[]>('SELECT name, email FROM users WHERE id = ?', [order.user_id]);
  if (users.length) sendOrderStatusEmail(users[0].email, users[0].name, order.id, 'cancelled').catch((e) => console.error(e));
  notifyUser(order.user_id, `Order #${order.id} cancelled`, paid ? 'Your refund is being processed.' : 'Your order was cancelled.', { orderId: order.id });
  if (paid) notifyStaff('Refund needed', `Order #${order.id} was cancelled after payment.`, { orderId: order.id, admin: true });
  return paid ? 'refund_pending' : 'cancelled';
}
