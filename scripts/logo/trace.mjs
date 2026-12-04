// Traces the original transparent PNG logos into straight-edged SVGs.
// The logo is never redrawn by hand: each colour class becomes a bitmap mask
// and potrace turns it into polygons (alphaMax 0 = corners only, no curves).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import potrace from 'potrace';
import { loadPngRgba, classMap } from './iou.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const FILL = { 1: '#0B38A9', 2: '#FCF9F2' };
const CURVE_ALPHA = Number(process.env.LOGO_ALPHA ?? 0);
// Symbol is pure polygons (corners only). Wordmark letters are rounded, so they keep curves.
const STRAIGHT = { turdSize: 2, alphaMax: 0, optCurve: false, threshold: 128, blackOnWhite: true };
const CURVED = { turdSize: 2, alphaMax: CURVE_ALPHA, optCurve: true, optTolerance: 0.1, threshold: 128, blackOnWhite: true };
const SILHOUETTE = (process.env.LOGO_SILHOUETTE ?? '1') === '1';

/** Black-on-white PNG of the pixels where keep(index) is true. */
function maskPng(width, height, keep, scale = 1) {
  const buf = Buffer.alloc(width * height, 255);
  for (let i = 0; i < buf.length; i++) if (keep(i)) buf[i] = 0;
  // Enlarge the classified mask, not the RGBA source: interpolation of source
  // colours/alpha would move the boundaries of the thin blue letter outlines.
  return sharp(buf, { raw: { width, height, channels: 1 } })
    .resize(width * scale, height * scale, { kernel: 'nearest' })
    .png().toBuffer();
}

function tracePath(png, fill, opts) {
  return new Promise((resolve, reject) => {
    const tracer = new potrace.Potrace();
    tracer.setParameters(opts);
    tracer.loadImage(png, (err) => (err ? reject(err) : resolve(tracer.getPathTag(fill))));
  });
}

/**
 * Paths for a region. Blue is traced as the whole silhouette (blue + cream) and
 * cream is laid on top, so the two layers never leave a hairline seam.
 * `hi` is the class map at SCALE x resolution. An optional integer maskScale
 * preserves its pixel boundaries while reducing potrace's fitting error;
 * coordinates are scaled back by the caller by SCALE * maskScale.
 */
async function regionPaths(hi, inRegion, opts, maskScale = 1) {
  const { classes, width, height } = hi;
  const parts = [];
  for (const code of [1, 2]) {
    let any = false;
    const png = await maskPng(width, height, (i) => {
      const c = classes[i];
      const hit = (code === 1 && SILHOUETTE ? c !== 0 : c === code) && inRegion(i);
      if (hit) any = true;
      return hit;
    }, maskScale);
    if (any) parts.push(await tracePath(png, FILL[code], opts));
  }
  return parts.join('');
}

const SCALE = Number(process.env.LOGO_SCALE ?? 1);

/** Class map of the PNG resampled to SCALE x size, for sub-pixel edge accuracy. */
async function hiResClasses(pngPath, width, height) {
  const { data, info } = await sharp(pngPath)
    .ensureAlpha()
    .resize(width * SCALE, height * SCALE, { kernel: process.env.LOGO_KERNEL ?? 'mitchell' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { classes: classMap(data), width: info.width, height: info.height };
}

const scaled = (body, scale = SCALE) => `<g transform="scale(${1 / scale})">${body}</g>`;

function bbox(classes, width) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let i = 0; i < classes.length; i++) {
    if (!classes[i]) continue;
    const x = i % width, y = (i / width) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/** The horizontal frame line: the run of mostly-blue rows closest to the logo's middle. */
function frameBand(classes, width, box) {
  const span = box.x1 - box.x0 + 1;
  const runs = [];
  let start = -1;
  for (let y = box.y0; y <= box.y1 + 1; y++) {
    let blue = 0;
    if (y <= box.y1) for (let x = box.x0; x <= box.x1; x++) if (classes[y * width + x] === 1) blue++;
    const full = y <= box.y1 && blue > span * 0.5;
    if (full && start < 0) start = y;
    if (!full && start >= 0) { runs.push([start, y - 1]); start = -1; }
  }
  const mid = (box.y0 + box.y1) / 2;
  runs.sort((a, b) => Math.abs((a[0] + a[1]) / 2 - mid) - Math.abs((b[0] + b[1]) / 2 - mid));
  if (!runs.length) throw new Error('frame line not found');
  return runs[0];
}

const svgDoc = (w, h, body, viewBox = `0 0 ${w} ${h}`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${body}</svg>\n`;

/** @param {'symbol'|'wordmark'|'full'} name @returns {Promise<string>} SVG text */
export async function traceLogo(name) {
  const sources = JSON.parse(await readFile(join(root, 'scripts/logo/sources.json'), 'utf8'));
  const { png } = sources[name];
  const { data, width, height } = await loadPngRgba(join(root, png));
  const classes = classMap(data);
  // Per-call options (no module state), so parallel traceLogo calls cannot interfere.
  const opts = name === 'symbol' ? STRAIGHT : CURVED;
  const hi = await hiResClasses(join(root, png), width, height);

  if (name !== 'symbol') {
    // Potrace's native-pixel polygon fit loses too much of the wordmark's thin
    // blue outline. Trace a 2x nearest-neighbour mask and restore its scale.
    const maskScale = name === 'wordmark' ? 2 : 1;
    return svgDoc(width, height, `<g id="${name}">${scaled(await regionPaths(hi, () => true, opts, maskScale), SCALE * maskScale)}</g>`);
  }

  // Band and split lines are found at 1x, then mapped to hi-res pixel space.
  const box = bbox(classes, width);
  const [bandTop, bandBottom] = frameBand(classes, width, box).map((y) => y * SCALE);
  const midX = ((box.x0 + box.x1 + 1) / 2) * SCALE;
  const W = hi.width;
  const row = (i) => (i / W) | 0;
  const inBand = (i) => row(i) >= bandTop && row(i) < bandBottom + SCALE;
  const quad = (top, left) => (i) =>
    !inBand(i) && (top ? row(i) < bandTop : row(i) >= bandBottom + SCALE) && (left ? i % W < midX : i % W >= midX);

  let body = '';
  for (const [id, top, left] of [
    ['m-top-left', true, true],
    ['m-top-right', true, false],
    ['m-bottom-left', false, true],
    ['m-bottom-right', false, false],
  ]) {
    body += `<g id="${id}">${scaled(await regionPaths(hi, quad(top, left), opts))}</g>`;
  }
  body += `<g id="frame-line">${scaled(await regionPaths(hi, inBand, opts))}</g>`;
  return svgDoc(width, height, body);
}

/** Favicon: the symbol with its viewBox cropped to the logo plus a small margin. */
async function writeFavicon(symbolSvg) {
  const { data, width } = await loadPngRgba(join(root, 'brand/transparent/11.png'));
  const box = bbox(classMap(data), width);
  const side = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 1.08;
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  const vb = `${Math.round(cx - side / 2)} ${Math.round(cy - side / 2)} ${Math.round(side)} ${Math.round(side)}`;
  const body = symbolSvg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  await writeFile(join(root, 'public/favicon.svg'), svgDoc(64, 64, body, vb));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sources = JSON.parse(await readFile(join(root, 'scripts/logo/sources.json'), 'utf8'));
  for (const [name, { out }] of Object.entries(sources)) {
    const svg = await traceLogo(name);
    await mkdir(dirname(join(root, out)), { recursive: true });
    await writeFile(join(root, out), svg);
    if (name === 'symbol') await writeFavicon(svg);
    console.log(`traced ${name} -> ${out} (${(svg.length / 1024).toFixed(1)} KB)`);
  }
}
