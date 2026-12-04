import { readFileSync, mkdtempSync, copyFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { measureIoU, classifyPixel } from '../../scripts/logo/iou.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const sources: Record<string, { png: string; out: string }> = JSON.parse(
  readFileSync(join(root, 'scripts/logo/sources.json'), 'utf8'),
);

describe('logo SVG fidelity', () => {
  for (const [name, { png, out }] of Object.entries(sources)) {
    it(`${name}: IoU >= 0.99 per colour class`, async () => {
      const iou = await measureIoU(join(root, out), join(root, png));
      for (const value of Object.values(iou)) {
        if (value !== null) expect(value).toBeGreaterThanOrEqual(0.99);
      }
    }, 60_000);
  }

  it('symbol keeps the four M parts and the frame line as separate groups', () => {
    const svg = readFileSync(join(root, sources.symbol.out), 'utf8');
    for (const id of ['m-top-left', 'm-top-right', 'm-bottom-left', 'm-bottom-right', 'frame-line']) {
      expect(svg).toContain(`id="${id}"`);
    }
  });

  it('anti-aliased pixels split at alpha 128', () => {
    expect(classifyPixel(0x0b, 0x38, 0xa9, 127)).toBe('none');
    expect(classifyPixel(0x0b, 0x38, 0xa9, 128)).toBe('blue');
    expect(classifyPixel(0xfc, 0xf9, 0xf2, 255)).toBe('cream');
  });

  it('works from a path with spaces and Turkish characters', async () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'mm-')), 'ö ü klasör');
    mkdirSync(dir);
    copyFileSync(join(root, sources.symbol.png), join(dir, 'logo.png'));
    copyFileSync(join(root, sources.symbol.out), join(dir, 'logo.svg'));
    const iou = await measureIoU(join(dir, 'logo.svg'), join(dir, 'logo.png'));
    expect(iou.blue).toBeGreaterThanOrEqual(0.99);
  }, 60_000);
});
