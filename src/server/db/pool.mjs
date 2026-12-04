import mysql from 'mysql2/promise';

export function databaseOptions(env = process.env) {
  if (env.DB_HOST && env.DB_HOST !== '127.0.0.1') throw new Error('DB_HOST must be 127.0.0.1');
  for (const key of ['DB_USER', 'DB_PASSWORD', 'DB_NAME']) {
    if (!env[key]) throw new Error('Database configuration missing');
  }
  const port = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DB_PORT');
  return { host: '127.0.0.1', port, user: env.DB_USER, password: env.DB_PASSWORD,
    database: env.DB_NAME, charset: 'utf8mb4', timezone: 'Z', connectionLimit: 5,
    queueLimit: 20, connectTimeout: 5000, multipleStatements: false };
}

let pool;
export function getPool() {
  return pool ??= mysql.createPool(databaseOptions());
}
