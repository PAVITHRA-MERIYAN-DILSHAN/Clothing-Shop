import 'dotenv/config';
import 'express-async-errors';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';

import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import watchlistRoutes from './routes/watchlist';
import historyRoutes from './routes/history';
import orderRoutes from './routes/orders';
import paymentRoutes from './routes/payments';
import uploadRoutes from './routes/upload';
import adminRoutes from './routes/admin';
import reviewRoutes from './routes/reviews';
import notificationRoutes from './routes/notifications';
import fileRoutes from './routes/files';
import { HttpError } from './utils/http';

const app = express();
app.set('trust proxy', 1); // correct https links behind ngrok / a host
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // PayHere notify is form-encoded
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/files', fileRoutes);

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: err?.code === 'EAUTH' || err?.responseCode ? 'Could not send email. Check Mailtrap settings.' : 'Server error' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '0.0.0.0', () => console.log(`API running on http://localhost:${port}`));
