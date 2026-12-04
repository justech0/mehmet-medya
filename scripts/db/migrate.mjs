import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { getPool } from '../../src/server/db/pool.mjs';

export async function migrate(connection, directory = new URL('../../migrations/', import.meta.url)) {
  await connection.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name VARCHAR(200) NOT NULL PRIMARY KEY, checksum CHAR(64) NOT NULL,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const files = (await readdir(directory)).filter(name => /^\d+-[a-z0-9-]+\.sql$/.test(name)).sort();
  for (const name of files) {
    const sql = await readFile(new URL(name, directory), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const [rows] = await connection.execute('SELECT checksum FROM schema_migrations WHERE name = ?', [name]);
    if (rows.length) {
      if (rows[0].checksum !== checksum) throw new Error('Applied migration changed');
      continue;
    }
    // MySQL DDL implicitly commits. Each statement is restartable; ledger follows all DDL.
    for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) await connection.query(statement);
    await connection.execute('INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)', [name, checksum]);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let pool;
  let connection;
  try {
    pool = getPool();
    connection = await pool.getConnection();
    const [rows] = await connection.execute("SELECT GET_LOCK('mehmetmedya-migrate', 10) AS acquired");
    if (rows[0].acquired !== 1) throw new Error('Migration lock unavailable');
    await migrate(connection);
    console.info('Migrations complete');
  } catch {
    console.error('Migration failed; verify database configuration and migration ledger locally.');
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.execute("SELECT RELEASE_LOCK('mehmetmedya-migrate')").catch(() => {});
      connection.release();
    }
    await pool?.end();
  }
}
