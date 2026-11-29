import pgPromise from 'pg-promise';
import { config } from '../config/env.js';

export const pgp = pgPromise({
  error(err) {
    console.error('Database pool error:', err.message);
  },
});

export const db = pgp({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  connectionTimeoutMillis: 2000,
});

export async function checkDbHealth() {
  try {
    await db.one('SELECT 1 AS ok');
    return true;
  } catch {
    return false;
  }
}
