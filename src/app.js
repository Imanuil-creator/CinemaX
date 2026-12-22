import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes.js';
import moviesRoutes from './routes/movies.routes.js';
import cinemasRoutes from './routes/cinemas.routes.js';
import screeningsRoutes from './routes/screenings.routes.js';
import eventsRoutes from './routes/events.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { guardBrowserMutations } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { pool } from './db/pool.js';

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(root, '../public');

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", 'data:'],
      mediaSrc: ["'self'"],
      styleSrc: ["'self'"],
      scriptSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  }
}));

app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (process.env.APP_ORIGIN && origin === process.env.APP_ORIGIN) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CinemaX-Request']
}));
app.use(express.json({ limit: '30kb' }));
app.use(cookieParser());
app.use(guardBrowserMutations);
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 180,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}));

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
});

app.use('/api/auth', authRoutes);
app.use('/api/movies', moviesRoutes);
app.use('/api/cinemas', cinemasRoutes);
app.use('/api/screenings', screeningsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/vendor', express.static(path.resolve(root, '../node_modules/bootstrap/dist'), { index: false }));
app.use(express.static(publicDir, { index: 'index.html', dotfiles: 'ignore', extensions: ['html'] }));
app.use('/api', notFound);
app.use(notFound);
app.use(errorHandler);

export default app;
