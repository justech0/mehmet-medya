import { fileURLToPath } from 'node:url';
import { isAbsolute } from 'node:path';
import { getPool } from './db/pool.mjs';
import { Repository } from './repository';
import { Auth } from './auth';
import { Snapshot, WorkService } from './works';
import { createNotifier } from './email';
import { requireSecret } from './security';

export function secret() { return requireSecret(process.env.SESSION_SECRET || ''); }
export function dataDirectory() {
  if (process.env.DATA_DIR) {
    if (!isAbsolute(process.env.DATA_DIR)) throw new Error('DATA_DIR must be absolute');
    return process.env.DATA_DIR;
  }
  // Runtime chunks live in dist/server/chunks; dev modules in src/server.
  if (import.meta.env.PROD) throw new Error('DATA_DIR is required in production');
  return fileURLToPath(new URL('../../var/', import.meta.url));
}
export function repository() { return new Repository(getPool()); }
export function auth() { return new Auth(repository(), secret()); }
export function snapshot() { return new Snapshot(dataDirectory()); }
export function workService() { return new WorkService(repository(), snapshot()); }
export const notify = createNotifier();
