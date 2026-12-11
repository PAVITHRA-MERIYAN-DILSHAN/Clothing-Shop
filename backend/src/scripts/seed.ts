import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../db';

const img = (t: string) => `https://placehold.co/600x800/png?text=${encodeURIComponent(t)}`;

(async () => {
  const user = (name: string, email: string, pass: string, role: string) =>
    bcrypt.hash(pass, 10).then((h) =>
      pool.query('INSERT IGNORE INTO users (name, email, password_hash, role, is_verified) VALUES (?,?,?,?,1)', [name, email, h, role]));
  await user('Shop Admin', 'admin@PMClothing.lk', 'Admin@123', 'admin');
  await user('Shop Staff', 'staff@PMClothing.lk', 'Staff@123', 'staff');

  await pool.query(`INSERT IGNORE INTO coupons (code, type, value, min_order, active) VALUES ('WELCOME10','percent',10,3000,1)`);
  await pool.query(`INSERT IGNORE INTO coupons (code, type, value, min_order, active) VALUES ('SAVE500','fixed',500,5000,1)`);

  for (const c of ['T-Shirts', 'Shirts', 'Jeans', 'Dresses', 'Jackets', 'Shoes'])
    await pool.query('INSERT IGNORE INTO categories (name) VALUES (?)', [c]);

  const [[{ n }]]: any = await pool.query('SELECT COUNT(*) n FROM products');
  if (!n) {
    const cat = async (name: string) => ((await pool.query('SELECT id FROM categories WHERE name=?', [name])) as any)[0][0].id;
    const S = ['S', 'M', 'L', 'XL'];
    const items: any[] = [
      ['Classic Cotton Tee', 'Soft 100% cotton crew neck tee.', 2490, 1990, 'T-Shirts', 'PMClothing', 'unisex', S, ['Black', 'White', 'Navy']],
      ['Linen Summer Shirt', 'Breathable linen, relaxed fit.', 5990, null, 'Shirts', 'PMClothing', 'men', S, ['Beige', 'Sky']],
      ['Slim Fit Denim', 'Stretch denim, mid rise.', 7990, 6490, 'Jeans', 'Indigo Co', 'men', ['30', '32', '34', '36'], ['Blue', 'Black']],
      ['Floral Midi Dress', 'Lightweight floral print midi dress.', 8990, null, 'Dresses', 'Bloom', 'women', S, ['Floral', 'Green']],
      ['Bomber Jacket', 'Water resistant bomber with ribbed cuffs.', 12990, 10990, 'Jackets', 'Northline', 'unisex', S, ['Olive', 'Black']],
      ['Canvas Sneakers', 'Everyday canvas sneakers.', 6490, null, 'Shoes', 'Stride', 'unisex', ['39', '40', '41', '42', '43'], ['White', 'Black']],
      ['Kids Graphic Tee', 'Fun print tee for kids.', 1890, null, 'T-Shirts', 'Little Thread', 'kids', ['4Y', '6Y', '8Y', '10Y'], ['Yellow', 'Red']],
      ['Ribbed Knit Top', 'Stretchy ribbed knit top.', 3490, 2990, 'Shirts', 'Bloom', 'women', S, ['Cream', 'Black']],
    ];
    let k = 0;
    for (const [name, desc, price, disc, c, brand, gender, sizes, colors] of items) {
      const variants: any[] = [];
      for (const s of sizes) for (const col of colors) variants.push([s, col, (k++ * 7) % 9 + 1]); // 1..9, varied
      const [ins]: any = await pool.query(
        `INSERT INTO products (name, description, price, discount_price, category_id, brand, gender, sizes, colors, images, stock)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [name, desc, price, disc, await cat(c), brand, gender, JSON.stringify(sizes), JSON.stringify(colors),
          JSON.stringify([img(name), img(name + ' 2')]), variants.reduce((a, v) => a + v[2], 0)]);
      await pool.query('INSERT INTO product_variants (product_id, size, color, stock) VALUES ?', [variants.map((v) => [ins.insertId, ...v])]);
    }
  }
  console.log('Seeded.\n  admin: admin@PMClothing.lk / Admin@123\n  staff: staff@PMClothing.lk / Staff@123\n  coupons: WELCOME10, SAVE500');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
