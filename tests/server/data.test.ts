import { describe, it, expect, vi } from 'vitest';
import { databaseOptions } from '../../src/server/db/pool.mjs';
import { Repository } from '../../src/server/repository';
import { migrate } from '../../scripts/db/migrate.mjs';

describe('database boundary', () => {
  it('fails closed when unconfigured and only connects to loopback', () => {
    expect(() => databaseOptions({})).toThrow();
    expect(() => databaseOptions({ DB_HOST: 'remote', DB_USER: 'test', DB_PASSWORD: 'test', DB_NAME: 'test' })).toThrow();
    expect(databaseOptions({ DB_USER: 'test', DB_PASSWORD: 'test', DB_NAME: 'test' }).host).toBe('127.0.0.1');
  });
  it('binds hostile input instead of interpolating SQL', async () => {
    const execute = vi.fn().mockResolvedValue([[], []]);
    const repo = new Repository({ execute } as never);
    const hostile = "' OR 1=1 --";
    await repo.adminByEmail(hostile);
    expect(execute.mock.calls[0][0]).not.toContain(hostile);
    expect(execute.mock.calls[0][1]).toEqual([hostile]);
  });
  it('releases and rolls back failed rate-limit transactions', async () => {
    const connection = { execute: vi.fn().mockRejectedValue(new Error('offline')), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() };
    const repo = new Repository({ getConnection: async () => connection } as never);
    await expect(repo.consumeLimit('login', 'hash', 5, 900)).rejects.toThrow();
    expect(connection.rollback).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
  });
  it('serializes rate decisions and records permitted login attempts', async () => {
    const execute = vi.fn().mockResolvedValue([{}, []]);
    execute.mockResolvedValueOnce([{}, []]).mockResolvedValueOnce([[{ attempts: 5, active: 1 }], []]);
    const c = { execute, beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() };
    const repo = new Repository({ getConnection: async () => c } as never);
    expect(await repo.consumeLimit('login', 'hash', 5, 900)).toBe(false);
    expect(execute.mock.calls[1][0]).toContain('FOR UPDATE');
    expect(execute.mock.calls.some(([sql]) => sql.includes('INSERT INTO login_attempts'))).toBe(false);
    execute.mockReset().mockResolvedValue([{}, []]);
    execute.mockResolvedValueOnce([{}, []]).mockResolvedValueOnce([[{ attempts: 0, active: 0 }], []]);
    expect(await repo.consumeLimit('login', 'hash', 5, 900)).toBe(true);
    expect(execute.mock.calls.some(([sql]) => sql.includes('INSERT INTO login_attempts'))).toBe(true);
  });
  it('migrations create all spec tables and skip an already applied migration', async () => {
    const applied: string[] = [];
    const query = vi.fn().mockResolvedValue([[], []]);
    const execute = vi.fn(async (sql: string, values: string[]) => {
      if (sql.startsWith('SELECT checksum')) return [applied.length ? [{ checksum: applied[0] }] : [], []];
      if (sql.startsWith('INSERT INTO schema_migrations')) applied.push(values[1]);
      return [[], []];
    });
    const c = { query, execute };
    await migrate(c);
    const ddl = query.mock.calls.map(([sql]) => sql).join('\n');
    for (const table of ['works', 'messages', 'admins', 'sessions', 'login_attempts']) expect(ddl).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    const count = query.mock.calls.length;
    await migrate(c);
    expect(query.mock.calls.length - count).toBe(1); // migration ledger only
  });
});
