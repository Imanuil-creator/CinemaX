import 'dotenv/config';
import app from './app.js';
import { pool } from './db/pool.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET должен содержать не менее 32 символов. Настройте файл .env.');
}
if (!process.env.DATABASE_URL) {
  throw new Error('Не задан DATABASE_URL. Настройте файл .env и базу PostgreSQL.');
}

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`CinemaX запущен: http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal}: закрываю сервер…`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
