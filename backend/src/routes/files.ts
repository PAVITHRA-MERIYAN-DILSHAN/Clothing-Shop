import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import PDFDocument from 'pdfkit';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';

const r = Router();

const verify = (t: any): any => {
  try { return jwt.verify(String(t), process.env.JWT_SECRET!); } catch { return null; }
};
const money = (n: number | string) => 'LKR ' + Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cell = (v: any) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// ---------- invoice PDF ----------
r.get('/invoice/:id', async (req, res) => {
  const p = verify(req.query.t);
  if (!p || p.purpose !== 'invoice' || String(p.orderId) !== req.params.id) return res.status(401).send('This link has expired. Open the invoice again from the app.');

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`, [req.params.id]);
  if (!rows.length) return res.status(404).send('Order not found');
  const [items] = await pool.query<RowDataPacket[]>('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
  drawInvoice(res, rows[0], items);
});

export function drawInvoice(res: Response, o: any, items: any[]) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="invoice-${o.id}.pdf"`);
  doc.pipe(res);

  doc.fontSize(26).font('Helvetica-Bold').text('PMClothing', 50, 50);
  doc.fontSize(10).font('Helvetica').fillColor('#666666').text('Tax invoice / receipt', 50, 82);
  doc.fillColor('#000000').fontSize(10)
    .text(`Invoice #${o.id}`, 350, 50, { width: 195, align: 'right' })
    .text(new Date(o.created_at).toLocaleDateString('en-GB'), 350, 65, { width: 195, align: 'right' })
    .text(`Payment: ${o.status}`, 350, 80, { width: 195, align: 'right' });

  doc.font('Helvetica-Bold').text('Bill to', 50, 130).font('Helvetica')
    .text(o.customer_name, 50, 146).text(o.customer_email, 50, 160).text(o.phone, 50, 174)
    .text(o.shipping_address + (o.district ? `, ${o.district}` : ''), 50, 188, { width: 260 });

  let y = 250;
  doc.rect(50, y - 6, 495, 22).fill('#F0F0F0').fillColor('#000000').font('Helvetica-Bold').fontSize(10);
  doc.text('Item', 56, y).text('Qty', 330, y).text('Price', 380, y).text('Amount', 470, y);
  doc.font('Helvetica');
  y += 26;
  for (const i of items) {
    if (y > 700) { doc.addPage(); y = 50; }
    const opt = [i.size && `Size ${i.size}`, i.color].filter(Boolean).join(', ');
    doc.text(i.name + (opt ? ` (${opt})` : ''), 56, y, { width: 260 });
    doc.text(String(i.qty), 330, y).text(money(i.price), 380, y).text(money(i.price * i.qty), 470, y);
    y += 24;
  }
  y += 10;
  const line = (label: string, value: string, bold = false) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').text(label, 350, y).text(value, 440, y, { width: 105, align: 'right' });
    y += 18;
  };
  line('Subtotal', money(o.subtotal || o.total));
  if (Number(o.discount) > 0) line(`Discount${o.coupon_code ? ` (${o.coupon_code})` : ''}`, '- ' + money(o.discount));
  line('Delivery', Number(o.delivery_fee) > 0 ? money(o.delivery_fee) : 'Free');
  line('Total', money(o.total), true);

  doc.font('Helvetica').fillColor('#666666').fontSize(9).text('Thank you for shopping with PMClothing.', 50, y + 40);
  doc.end();
}

// ---------- CSV exports (admin) ----------
r.get('/csv/:type', async (req, res) => {
  const p = verify(req.query.t);
  if (!p || p.purpose !== 'csv' || p.type !== req.params.type) return res.status(401).send('This link has expired. Create it again from the app.');

  let head: string[]; let rows: any[][];
  if (p.type === 'orders') {
    const [o] = await pool.query<RowDataPacket[]>(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email FROM orders o JOIN users u ON u.id = o.user_id
       WHERE YEAR(o.created_at) = ? ORDER BY o.created_at`, [Number(p.year)]);
    head = ['Order', 'Date', 'Customer', 'Email', 'Phone', 'District', 'Status', 'Delivery', 'Refund', 'Subtotal', 'Discount', 'Delivery fee', 'Total', 'Coupon', 'PayHere payment id'];
    rows = o.map((x) => [x.id, new Date(x.created_at).toISOString().slice(0, 19).replace('T', ' '), x.customer_name, x.customer_email, x.phone, x.district, x.status, x.delivery_status, x.refund_status, x.subtotal, x.discount, x.delivery_fee, x.total, x.coupon_code, x.payhere_payment_id]);
  } else if (p.type === 'customers') {
    const [c] = await pool.query<RowDataPacket[]>(
      `SELECT u.name, u.email, u.phone, u.created_at, COUNT(o.id) AS orders,
         COALESCE(SUM(CASE WHEN o.status = 'paid' THEN o.total END), 0) AS spent
       FROM users u LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'user' AND u.is_verified = 1 GROUP BY u.id ORDER BY spent DESC`);
    head = ['Name', 'Email', 'Phone', 'Joined', 'Orders', 'Total spent (paid)'];
    rows = c.map((x) => [x.name, x.email, x.phone, new Date(x.created_at).toISOString().slice(0, 10), x.orders, x.spent]);
  } else return res.status(404).send('Unknown export');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${p.type}${p.type === 'orders' ? '-' + p.year : ''}.csv"`);
  res.send('\ufeff' + [head, ...rows].map((r2) => r2.map(cell).join(',')).join('\n'));
});

export default r;
