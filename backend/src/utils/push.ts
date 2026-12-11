import { RowDataPacket } from 'mysql2';
import { pool } from '../db';

async function sendPush(tokens: string[], title: string, body: string, data: object) {
  const messages = tokens
    .filter((t) => /^Expo(nent)?PushToken\[/.test(t))
    .map((to) => ({ to, title, body, data, sound: 'default' }));
  if (!messages.length) return;
  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    });
  } catch (e) { console.error('Push failed', e); }
}

// saves an in-app notification and sends a push. Never throws.
export async function notifyUsers(userIds: number[], title: string, body: string, data: object = {}) {
  if (!userIds.length) return;
  try {
    await pool.query('INSERT INTO notifications (user_id, title, body, data) VALUES ?',
      [userIds.map((id) => [id, title, body, JSON.stringify(data)])]);
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT push_token FROM users WHERE id IN (?) AND push_token IS NOT NULL', [userIds]);
    await sendPush(rows.map((r) => r.push_token), title, body, data);
  } catch (e) { console.error('Notify failed', e); }
}

export const notifyUser = (id: number, title: string, body: string, data: object = {}) => notifyUsers([id], title, body, data);

export async function notifyStaff(title: string, body: string, data: object = {}) {
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT id FROM users WHERE role IN ('admin','staff')`);
  await notifyUsers(rows.map((r) => r.id), title, body, data);
}
