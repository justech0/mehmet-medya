import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Home from '../../src/pages/index.astro';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');
function files(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const full = join(path, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}
const sourceFiles = files(join(root, 'src')).filter((path) => /\.(astro|css|[cm]?[jt]sx?)$/.test(path));
let html: string;
beforeAll(async () => {
  const container = await AstroContainer.create();
  html = await container.renderToString(Home);
});

describe('F1 design system contract', () => {
  it('keeps literal colors exclusively in tokens.css (brand assets are unchanged inputs)', () => {
    for (const path of sourceFiles) {
      if (relative(root, path).replaceAll('\\', '/') === 'src/styles/tokens.css') continue;
      const source = readFileSync(path, 'utf8');
      expect(source, relative(root, path)).not.toMatch(/#[\da-f]{3,8}\b/i);
      expect(source, relative(root, path)).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\(/i);
    }
  });

  it('imports local variable fonts and never a remote font stylesheet', () => {
    const css = read('src/styles/fonts.css');
    expect(css).toContain('@fontsource-variable/archivo/standard.css');
    expect(css).toContain('@fontsource-variable/roboto-mono/wght.css');
    for (const path of sourceFiles) {
      const source = readFileSync(path, 'utf8');
      expect(source, relative(root, path)).not.toMatch(/(?:fonts\.(?:googleapis|gstatic)\.com|fonts\.bunny\.net|cdn\.jsdelivr\.net.*fontsource)/i);
      expect(source, relative(root, path)).not.toMatch(/@import\s+(?:url\()?['"]https?:|url\(['"]?https?:.*\.(?:woff2?|ttf|otf)/i);
    }
    for (const [name, cssName] of [['archivo', 'standard.css'], ['roboto-mono', 'wght.css']]) {
      const fontCss = read(`node_modules/@fontsource-variable/${name}/${cssName}`);
      expect(fontCss).not.toMatch(/https?:/);
      expect(fontCss).toContain('font-display: swap');
      for (const match of fontCss.matchAll(/url\(\.\/([^)]*)\)/g)) {
        expect(readFileSync(join(root, 'node_modules/@fontsource-variable', name, match[1])).byteLength).toBeGreaterThan(0);
      }
    }
    const archivoCss = read('node_modules/@fontsource-variable/archivo/standard.css');
    expect(archivoCss).toContain('font-stretch: 62% 125%');
    expect(archivoCss).toContain('font-weight: 100 900');
  });

  it.each(['archivo', 'roboto-mono'])('%s declares coverage for every Turkish glyph', (name) => {
    const cssName = name === 'archivo' ? 'standard.css' : 'wght.css';
    const css = read(`node_modules/@fontsource-variable/${name}/${cssName}`);
    const ranges = [...css.matchAll(/U\+([\dA-F]+)(?:-([\dA-F]+))?/gi)]
      .map(([, min, max]) => [parseInt(min, 16), parseInt(max ?? min, 16)]);
    for (const glyph of 'ğüşıöçİĞÜŞIÖÇ') {
      const point = glyph.codePointAt(0)!;
      expect(ranges.some(([min, max]) => point >= min && point <= max), `${name}: ${glyph}`).toBe(true);
    }
    const metadata = JSON.parse(read(`node_modules/@fontsource-variable/${name}/metadata.json`));
    expect(metadata.subsets).toEqual(expect.arrayContaining(['latin', 'latin-ext']));
    expect(metadata.variable).toHaveProperty('wght');
    if (name === 'archivo') expect(metadata.variable).toHaveProperty('wdth');
  });

  it('provides the reduced-motion override', () => {
    expect(read('src/styles/global.css')).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(read('src/styles/global.css')).toContain('animation: none !important');
  });
});

describe('rendered Turkish home page', () => {
  it('renders lang=tr, one main landmark and exactly one h1', () => {
    expect(html).toMatch(/<html\s+lang="tr"/);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html.match(/<main\b/g)).toHaveLength(1);
  });

  it('includes the spec headings in the actual index composition', () => {
    const headings = [...html.matchAll(/<h[123]\b[^>]*>([\s\S]*?)<\/h[123]>/g)].map(([, text]) =>
      text.replace(/<br\b[^>]*>/g, ' ').replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim());
    for (const title of ['Fikirden son kareye.', 'Yaptığımız işler', 'Hizmetler', 'Video Prodüksiyon', 'Sosyal Medya & Meta', 'Web Sitesi', 'İki M, tek kadraj.', 'Son kare sizin.']) {
      expect(headings).toContain(title);
    }
  });

  it('has working local anchors and verified direct contact links', () => {
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(target);
    expect(html).toContain('https://wa.me/905523049572');
    expect(html).toContain('tel:+905523049572');
    expect(html).toContain('https://www.instagram.com/mehmettmedya/');
    expect(html).toContain('https://x.com/Mehmettdayan');
  });

  it('exposes honest empty states without mock projects or inert playback controls', () => {
    expect(html).toContain('Showreel hazırlanıyor.');
    expect(html).toContain('İşler yakında bu kadrajda.');
    for (const track of ['V1', 'V2', 'V3', 'V4']) expect(html).toContain(track);
    expect(html).not.toMatch(/<canvas|<script|<iframe|<button|href="\/isler\//);
  });
});
