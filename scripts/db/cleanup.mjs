import { getPool } from '../../src/server/db/pool.mjs';
let pool;
try {
  pool = getPool();
  await pool.execute('DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP(3)');
  await pool.execute('DELETE FROM rate_limits WHERE reset_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY');
  await pool.execute('DELETE FROM login_attempts WHERE attempted_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY');
  console.info('Expired security records removed.');
} catch { console.error('Cleanup failed; check DB configuration locally.'); process.exitCode = 1; }
finally { await pool?.end(); }
