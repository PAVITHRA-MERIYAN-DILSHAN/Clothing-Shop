import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { HttpError } from './http';

const WESTERN = ['Colombo', 'Gampaha', 'Kalutara'];
const OTHER = ['Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
  'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura',
  'Polonnaruwa', 'Badulla', 'Monaragala', 'Ratnapura', 'Kegalle'];

export const FEE_WESTERN = () => Number(process.env.FEE_WESTERN || 350);
export const FEE_OTHER = () => Number(process.env.FEE_OTHER || 550);
export const FREE_OVER = () => Number(process.env.FREE_DELIVERY_OVER || 20000);

export const districts = () =>
  [...WESTERN.map((name) => ({ name, fee: FEE_WESTERN() })), ...OTHER.map((name) => ({ name, fee: FEE_OTHER() }))]
    .sort((a, b) => a.name.localeCompare(b.name));

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface CartItem { productId: number; size?: string | null; color?: string | null; qty: number; }

// One place that decides prices, stock, coupon and delivery fee. The app never sends prices.
export async function priceCart(items: CartItem[], district: string, couponCode?: string | null) {
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Cart is empty');
  const zone = districts().find((d) => d.name === district);
  if (!zone) throw new HttpError(400, 'Select a delivery district');

  const ids = [...new Set(items.map((i) => Number(i.productId)))];
  const [prods] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, price, discount_price, stock FROM products WHERE id IN (?)', [ids]);
  const [vars] = await pool.query<RowDataPacket[]>(
    'SELECT product_id, size, color, stock FROM product_variants WHERE product_id IN (?)', [ids]);

  let subtotal = 0;
  const lines: any[] = [];
  for (const i of items) {
    const p = prods.find((x) => x.id === Number(i.productId));
    const qty = Number(i.qty);
    if (!p || !Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'Invalid item in cart');

    let stock: number = p.stock;
    const pv = vars.filter((v) => v.product_id === p.id);
    if (pv.length) {
      const v = pv.find((x) => x.size === (i.size || '') && x.color === (i.color || ''));
      if (!v) throw new HttpError(400, `${p.name}: the selected size or colour is not available`);
      stock = v.stock;
    }
    if (stock < qty) throw new HttpError(400, stock > 0 ? `Only ${stock} left of ${p.name}` : `${p.name} is sold out`);

    const price = p.discount_price ?? p.price;
    subtotal += price * qty;
    lines.push([p.id, p.name, price, i.size || null, i.color || null, qty]);
  }
  subtotal = round2(subtotal);

  let discount = 0;
  let coupon: string | null = null;
  if (couponCode && couponCode.trim()) {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM coupons WHERE code = ?', [couponCode.trim().toUpperCase()]);
    const c = rows[0];
    if (!c || !c.active) throw new HttpError(400, 'This coupon code is not valid');
    if (c.expires_at && new Date(c.expires_at) < new Date()) throw new HttpError(400, 'This coupon has expired');
    if (c.max_uses !== null && c.used_count >= c.max_uses) throw new HttpError(400, 'This coupon has been fully used');
    if (subtotal < c.min_order) throw new HttpError(400, `Spend at least LKR ${c.min_order} to use this coupon`);
    discount = c.type === 'percent' ? round2((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
    coupon = c.code;
  }

  const after = subtotal - discount;
  const deliveryFee = after >= FREE_OVER() ? 0 : zone.fee;
  return { lines, subtotal, discount, deliveryFee, total: round2(after + deliveryFee), coupon, district: zone.name };
}
