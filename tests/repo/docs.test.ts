import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string) => readFileSync(root + p, 'utf8');

describe('AI handoff docs', () => {
  it('all five docs exist', () => {
    for (const f of ['AGENTS.md', 'docs/PROJECT_STATE.md', 'docs/DECISIONS.md', 'docs/DESIGN_SYSTEM.md', 'docs/ASSET_MANIFEST.md']) {
      expect(existsSync(root + f), f).toBe(true);
    }
  });

  it('AGENTS.md is short and points to PROJECT_STATE', () => {
    const text = read('AGENTS.md');
    expect(text.split(/\r?\n/).length).toBeLessThanOrEqual(150);
    expect(text).toContain('PROJECT_STATE');
  });

  it('PROJECT_STATE.md has the three fixed sections', () => {
    const text = read('docs/PROJECT_STATE.md');
    for (const h of ['## Şu an', '## Sıradaki 3 iş', '## Engeller']) expect(text).toContain(h);
  });

  it('ASSET_MANIFEST.md lists every generated logo file', () => {
    const text = read('docs/ASSET_MANIFEST.md');
    for (const p of ['public/brand/logo-symbol.svg', 'public/brand/logo-wordmark.svg', 'public/brand/logo-full.svg', 'public/favicon.svg']) {
      expect(text).toContain(p);
    }
  });
});
