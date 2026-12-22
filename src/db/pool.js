import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;
const ssl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl,
  max: 8,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});

pool.on('error', (error) => console.error('Неожиданная ошибка PostgreSQL:', error.message));
