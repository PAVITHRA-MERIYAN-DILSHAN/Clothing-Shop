import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mysql, { Connection } from 'mysql2/promise';

async function ensureColumn(conn: Connection, table: string, column: string, ddl: string) {
  const [cols]: any = await conn.query(
    `SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]);
  if (!cols.length) {
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${ddl}`);
    console.log(`Added ${table}.${column}`);
  }
}

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  // creates every missing table (new installs and upgrades)
  await conn.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));

  // upgrade older databases: add columns that were introduced later
  await ensureColumn(conn, 'users', 'push_token', 'VARCHAR(200) NULL');
  await conn.query(`ALTER TABLE users MODIFY role ENUM('user','staff','admin') NOT NULL DEFAULT 'user'`);
  await ensureColumn(conn, 'orders', 'delivery_status', `ENUM('processing','shipped','delivered') NOT NULL DEFAULT 'processing'`);
  await ensureColumn(conn, 'orders', 'subtotal', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
  await ensureColumn(conn, 'orders', 'discount', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
  await ensureColumn(conn, 'orders', 'delivery_fee', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
  await ensureColumn(conn, 'orders', 'coupon_code', 'VARCHAR(30) NULL');
  await ensureColumn(conn, 'orders', 'district', 'VARCHAR(40) NULL');
  await ensureColumn(conn, 'orders', 'refund_status', `ENUM('none','pending','refunded') NOT NULL DEFAULT 'none'`);
  await ensureColumn(conn, 'orders', 'cancel_reason', 'VARCHAR(255) NULL');

  console.log('Database and tables are ready');
  await conn.end();
})().catch((e) => { console.error(e); process.exit(1); });
