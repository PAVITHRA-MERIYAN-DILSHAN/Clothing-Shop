import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { auth, adminOnly, staffOnly, optionalAuth, AuthReq } from '../middleware/auth';
import { notifyUsers } from '../utils/push';

const r = Router();

const SORTS: Record<string, string> = {
  newest: 'p.created_at DESC',
  price_asc: 'COALESCE(p.discount_price, p.price) ASC',
  price_desc: 'COALESCE(p.discount_price, p.price) DESC',
  popular: 'p.views DESC',
};

const WATCH = 'EXISTS(SELECT 1 FROM watchlist w WHERE w.user_id = ? AND w.product_id = p.id) AS is_watchlisted';
const RATING = `(SELECT ROUND(AVG(rv.rating),1) FROM reviews rv WHERE rv.product_id = p.id) AS rating_avg,
                (SELECT COUNT(*) FROM reviews rv WHERE rv.product_id = p.id) AS rating_count`;

interface Variant { size: string; color: string; stock: number; }

function cleanVariants(v: any): Variant[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: Variant[] = [];
  for (const x of v) {
    const size = String(x?.size ?? '').trim();
    const color = String(x?.color ?? '').trim();
    const stock = Math.max(0, parseInt(x?.stock, 10) || 0);
    const key = size + '|' + color;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ size, color, stock });
  }
  return out;
}

function clean(b: any) {
  return {
    name: String(b.name || '').trim(),
    description: b.description ?? '',
    price: Number(b.price),
    discount_price: b.discount_price ? Number(b.discount_price) : null,
    category_id: b.category_id ? Number(b.category_id) : null,
    brand: b.brand || null,
    gender: ['men', 'women', 'kids', 'unisex'].includes(b.gender) ? b.gender : 'unisex',
    sizes: JSON.stringify(b.sizes ?? []),
    colors: JSON.stringify(b.colors ?? []),
    images: JSON.stringify(b.images ?? []),
    stock: Number(b.stock ?? 0),
    variants: cleanVariants(b.variants),
  };
}

function invalid(p: ReturnType<typeof clean>) {
  if (!p.name) return 'Product name is required';
  if (!(p.price > 0)) return 'Price must be greater than 0';
  if (p.discount_price !== null && p.discount_price >= p.price) return 'Sale price must be lower than the price';
  if (!Number.isInteger(p.stock) || p.stock < 0) return 'Stock must be 0 or more';
  return null;
}

// when a product has variants, sizes/colors/stock are derived from them
async function saveVariants(productId: number, variants: Variant[]) {
  await pool.query('DELETE FROM product_variants WHERE product_id = ?', [productId]);
  if (!variants.length) return;
  await pool.query('INSERT INTO product_variants (product_id, size, color, stock) VALUES ?',
    [variants.map((v) => [productId, v.size, v.color, v.stock])]);
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  await pool.query('UPDATE products SET sizes = ?, colors = ?, stock = ? WHERE id = ?',
    [JSON.stringify(sizes), JSON.stringify(colors), variants.reduce((n, v) => n + v.stock, 0), productId]);
}

// ---------- categories ----------
r.get('/categories', async (_req, res) => {
  const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name');
  res.json(rows);
});
r.post('/categories', auth, staffOnly, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ message: 'Category name is required' });
  await pool.query('INSERT IGNORE INTO categories (name) VALUES (?)', [name]);
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id, name FROM categories WHERE name = ?', [name]);
  res.status(201).json(rows[0]);
});
r.delete('/categories/:id', auth, adminOnly, async (req, res) => {
  await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ message: 'Category deleted' });
});

// ---------- list + search + filter ----------
r.get('/', optionalAuth, async (req: AuthReq, res) => {
  const q = req.query as Record<string, string>;
  const where: string[] = [];
  const params: any[] = [];
  if (q.search) {
    const s = `%${q.search}%`;
    where.push('(p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)');
    params.push(s, s, s);
  }
  if (q.category) { where.push('p.category_id = ?'); params.push(q.category); }
  if (q.gender) { where.push('p.gender = ?'); params.push(q.gender); }
  if (q.minPrice) { where.push('COALESCE(p.discount_price, p.price) >= ?'); params.push(Number(q.minPrice)); }
  if (q.maxPrice) { where.push('COALESCE(p.discount_price, p.price) <= ?'); params.push(Number(q.maxPrice)); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(q.limit) || 20));
  const order = SORTS[q.sort] || SORTS.newest;

  const [[{ total }]] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM products p ${w}`, params);
  const [items] = await pool.query(
    `SELECT p.*, c.name AS category_name, ${WATCH}, ${RATING}
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${w} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [req.user?.id ?? 0, ...params, limit, (page - 1) * limit]
  );
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// ---------- single product (also records view history) ----------
r.get('/:id', optionalAuth, async (req: AuthReq, res) => {
  const id = Number(req.params.id);
  const uid = req.user?.id ?? 0;
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, c.name AS category_name, ${WATCH}, ${RATING}
     FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`, [uid, id]);
  if (!rows.length) return res.status(404).json({ message: 'Product not found' });

  await pool.query('UPDATE products SET views = views + 1 WHERE id = ?', [id]);
  if (uid) {
    await pool.query(
      'INSERT INTO view_history (user_id, product_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE viewed_at = NOW()', [uid, id]);
  }
  const [variants] = await pool.query('SELECT size, color, stock FROM product_variants WHERE product_id = ? ORDER BY id', [id]);
  const [related] = await pool.query(
    `SELECT p.*, ${WATCH}, ${RATING} FROM products p
     WHERE p.category_id <=> ? AND p.id <> ? ORDER BY p.created_at DESC LIMIT 6`,
    [uid, rows[0].category_id, id]);
  res.json({ ...rows[0], variants, related });
});

// ---------- admin CRUD ----------
r.post('/', auth, staffOnly, async (req, res) => {
  const p = clean(req.body);
  const err = invalid(p);
  if (err) return res.status(400).json({ message: err });
  const [ins]: any = await pool.query(
    `INSERT INTO products (name, description, price, discount_price, category_id, brand, gender, sizes, colors, images, stock)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [p.name, p.description, p.price, p.discount_price, p.category_id, p.brand, p.gender, p.sizes, p.colors, p.images, p.stock]);
  await saveVariants(ins.insertId, p.variants);
  res.status(201).json({ id: ins.insertId });
});

r.put('/:id', auth, staffOnly, async (req, res) => {
  const p = clean(req.body);
  const err = invalid(p);
  if (err) return res.status(400).json({ message: err });
  const [old] = await pool.query<RowDataPacket[]>('SELECT price, discount_price FROM products WHERE id = ?', [req.params.id]);
  if (!old.length) return res.status(404).json({ message: 'Product not found' });

  await pool.query(
    `UPDATE products SET name=?, description=?, price=?, discount_price=?, category_id=?, brand=?, gender=?,
     sizes=?, colors=?, images=?, stock=? WHERE id=?`,
    [p.name, p.description, p.price, p.discount_price, p.category_id, p.brand, p.gender, p.sizes, p.colors, p.images, p.stock, req.params.id]);
  await saveVariants(Number(req.params.id), p.variants);

  // price drop alert for everyone who has it in their watchlist
  const before = old[0].discount_price ?? old[0].price;
  const now = p.discount_price ?? p.price;
  if (now < before) {
    const [watchers] = await pool.query<RowDataPacket[]>('SELECT user_id FROM watchlist WHERE product_id = ?', [req.params.id]);
    notifyUsers(watchers.map((w) => w.user_id), 'Price drop',
      `${p.name} is now LKR ${now.toLocaleString('en-LK')} (was LKR ${before.toLocaleString('en-LK')})`,
      { productId: Number(req.params.id) });
  }
  res.json({ message: 'Product updated' });
});

r.delete('/:id', auth, adminOnly, async (req, res) => {
  const [del]: any = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  if (!del.affectedRows) return res.status(404).json({ message: 'Product not found' });
  res.json({ message: 'Product deleted' });
});

export default r;
