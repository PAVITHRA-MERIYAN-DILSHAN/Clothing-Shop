import { Request } from 'express';
import jwt from 'jsonwebtoken';

// short lived link for downloads (invoice PDF, CSV). The phone opens it in the browser.
export function fileLink(req: Request, path: string, payload: object) {
  const t = jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: '10m' });
  return `${req.protocol}://${req.get('host')}/api/files/${path}?t=${t}`;
}
