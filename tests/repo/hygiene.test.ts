import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string) => readFileSync(root + p, 'utf8');

describe('repo hygiene', () => {
  it('.gitignore keeps secrets and build output out', () => {
    const lines = read('.gitignore').split(/\r?\n/).map((l) => l.trim());
    for (const entry of ['.env', '.env.*', '!.env.example', 'node_modules', 'dist']) {
      expect(lines).toContain(entry);
    }
  });

  it('package.json pins a Hostinger-compatible Node range', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.engines.node).toBe('>=22.23.4 <25');
    expect(pkg.type).toBe('module');
  });

  it('.nvmrc is 22', () => {
    expect(read('.nvmrc').trim()).toBe('22');
  });

  it('.env.example has keys only, no values', () => {
    expect(existsSync(root + '.env.example')).toBe(true);
    const lines = read('.env.example').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toMatch(/^[A-Z0-9_]+=$/);
  });
});
