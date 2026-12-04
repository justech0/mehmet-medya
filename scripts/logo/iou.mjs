// Measures how faithfully an SVG reproduces an original PNG logo.
// Both images are rasterised to the PNG's size and every pixel is put in a
// colour class (none | blue | cream). IoU is computed per class.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';

export const PALETTE = {
  blue: [0x0b, 0x38, 0xa9],
  cream: [0xfc, 0xf9, 0xf2],
};

/** Alpha below 128 counts as empty; otherwise the nearest palette colour. */
export function classifyPixel(r, g, b, a) {
  if (a < 128) return 'none';
  let best = 'none';
  let bestDist = Infinity;
  for (const [name, [pr, pg, pb]] of Object.entries(PALETTE)) {
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}

/** RGBA buffer -> Uint8Array of class codes (0 none, 1 blue, 2 cream). */
export function classMap(rgba) {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const c = classifyPixel(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]);
    out[p] = c === 'blue' ? 1 : c === 'cream' ? 2 : 0;
  }
  return out;
}

export async function loadPngRgba(pngPath) {
  const { data, info } = await sharp(pngPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

export async function renderSvgRgba(svgPath, width) {
  const svg = await readFile(svgPath, 'utf8');
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)' }).render();
  return { data: img.pixels, width: img.width, height: img.height };
}

/** @returns {Promise<{blue: number|null, cream: number|null}>} null = class absent in both */
export async function measureIoU(svgPath, pngPath) {
  const png = await loadPngRgba(pngPath);
  const svg = await renderSvgRgba(svgPath, png.width);
  if (svg.height !== png.height) throw new Error(`size mismatch ${svg.width}x${svg.height} vs ${png.width}x${png.height}`);
  const a = classMap(png.data);
  const b = classMap(svg.data);
  const result = {};
  for (const [name, code] of [['blue', 1], ['cream', 2]]) {
    let inter = 0;
    let union = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i] === code;
      const y = b[i] === code;
      if (x && y) inter++;
      if (x || y) union++;
    }
    result[name] = union === 0 ? null : inter / union;
  }
  return result;
}
