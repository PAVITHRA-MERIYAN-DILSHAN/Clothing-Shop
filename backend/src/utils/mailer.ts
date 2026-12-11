import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.MAILTRAP_HOST || 'sandbox.smtp.mailtrap.io',
  port: Number(process.env.MAILTRAP_PORT || 2525),
  auth: { user: process.env.MAILTRAP_USER, pass: process.env.MAILTRAP_PASS },
});

const FROM = () => process.env.MAIL_FROM || 'PMClothing <no-reply@PMClothing.lk>';
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const money = (n: number | string) =>
  'LKR ' + Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const wrap = (inner: string) => `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#121A16">
    <div style="font-size:22px;font-weight:800;margin-bottom:16px">PMClothing</div>
    ${inner}
    <p style="color:#6B746F;font-size:12px;margin-top:28px">You are receiving this because you shop with PMClothing.</p>
  </div>`;

const codeBox = (code: string) =>
  `<div style="font-size:34px;letter-spacing:10px;font-weight:700;background:#F3F4F0;padding:16px;text-align:center;border-radius:8px">${esc(code)}</div>`;

export async function sendVerificationEmail(to: string, name: string, code: string) {
  await transporter.sendMail({
    from: FROM(), to,
    subject: `${code} is your PMClothing verification code`,
    text: `Hi ${name},\n\nYour verification code is ${code}. It expires in 10 minutes.\n\nIf you did not sign up, ignore this email.`,
    html: wrap(`<h2 style="margin:0 0 8px">Hi ${esc(name)},</h2><p>Enter this code in the app to verify your email:</p>${codeBox(code)}
      <p style="color:#6B746F;font-size:13px">The code expires in 10 minutes. If you did not sign up, ignore this email.</p>`),
  });
}

export async function sendPasswordResetEmail(to: string, name: string, code: string) {
  await transporter.sendMail({
    from: FROM(), to,
    subject: `${code} is your PMClothing password reset code`,
    text: `Hi ${name},\n\nYour password reset code is ${code}. It expires in 10 minutes.\n\nIf you did not ask for this, ignore this email.`,
    html: wrap(`<h2 style="margin:0 0 8px">Reset your password</h2><p>Hi ${esc(name)}, enter this code in the app to choose a new password:</p>${codeBox(code)}
      <p style="color:#6B746F;font-size:13px">The code expires in 10 minutes. If you did not ask for this, ignore this email.</p>`),
  });
}

export interface MailItem { name: string; price: number; size?: string | null; color?: string | null; qty: number; }
export interface MailOrder { id: number; total: number; subtotal: number; discount: number; delivery_fee: number; shipping_address: string; phone: string; }

export async function sendOrderConfirmationEmail(to: string, name: string, order: MailOrder, items: MailItem[]) {
  const td = 'padding:8px 0;border-bottom:1px solid #E1E4DD';
  const rows = items.map((i) => `
    <tr>
      <td style="${td}">${esc(i.name)}<br><span style="color:#6B746F;font-size:12px">${esc([i.size && 'Size ' + i.size, i.color].filter(Boolean).join(' | '))}</span></td>
      <td style="${td};text-align:center">${i.qty}</td>
      <td style="${td};text-align:right">${money(i.price * i.qty)}</td>
    </tr>`).join('');
  const line = (label: string, value: string, bold = false) =>
    `<tr><td colspan="2" style="padding-top:8px;${bold ? 'font-weight:700' : 'color:#6B746F'}">${label}</td><td style="padding-top:8px;text-align:right;${bold ? 'font-weight:800' : ''}">${value}</td></tr>`;

  await transporter.sendMail({
    from: FROM(), to,
    subject: `Order #${order.id} confirmed - PMClothing`,
    text: `Hi ${name},\n\nThanks for your order #${order.id}. We received your payment of ${money(order.total)}.\n` +
      items.map((i) => `- ${i.qty} x ${i.name}`).join('\n') +
      `\n\nDelivery to: ${order.shipping_address}\nPhone: ${order.phone}\n\nWe will email you when it ships.`,
    html: wrap(`
      <h2 style="margin:0 0 6px">Thanks, ${esc(name)}. Your order is confirmed.</h2>
      <p style="margin:0 0 16px;color:#6B746F">Order #${order.id}. We received your payment.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <tr style="color:#6B746F;font-size:12px"><td>Item</td><td style="text-align:center">Qty</td><td style="text-align:right">Amount</td></tr>
        ${rows}
        ${line('Subtotal', money(order.subtotal || order.total))}
        ${order.discount > 0 ? line('Discount', '- ' + money(order.discount)) : ''}
        ${line('Delivery', order.delivery_fee > 0 ? money(order.delivery_fee) : 'Free')}
        ${line('Total paid', money(order.total), true)}
      </table>
      <div style="background:#F3F4F0;border-radius:8px;padding:12px;margin-top:20px;font-size:14px">
        <b>Delivery address</b><br>${esc(order.shipping_address)}<br>${esc(order.phone)}
      </div>
      <p style="margin-top:16px">We will email you again when your order ships.</p>`),
  });
}

const STATUS_COPY = {
  shipped: ['is on its way', 'has been shipped and will reach you soon.'],
  delivered: ['was delivered', 'has been delivered. We hope you love it. You can now leave a review in the app.'],
  cancelled: ['was cancelled', 'has been cancelled. If you paid, a refund will follow.'],
  refunded: ['was refunded', 'has been refunded. It can take a few days to show on your card.'],
} as const;

export async function sendOrderStatusEmail(to: string, name: string, orderId: number, kind: keyof typeof STATUS_COPY) {
  const [subject, text] = STATUS_COPY[kind];
  await transporter.sendMail({
    from: FROM(), to,
    subject: `Order #${orderId} ${subject}`,
    text: `Hi ${name}, your order #${orderId} ${text}`,
    html: wrap(`<h2 style="margin:0 0 8px">Order #${orderId} ${subject}</h2><p>Hi ${esc(name)}, your order <b>#${orderId}</b> ${text}</p>`),
  });
}
