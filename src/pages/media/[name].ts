import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dataDirectory } from '../../server/runtime';
export const prerender = false;
const types: Record<string, string> = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm' };
export const GET: APIRoute = async ({ params, request }) => {
  const name = params.name ?? '';
  if (!/^[a-f0-9]{32}\.(avif|webp|jpg|png|mp4|webm)$/.test(name)) return new Response(null, { status: 404 });
  let bytes: Buffer;
  try { bytes = await readFile(join(dataDirectory(), 'media', name)); }
  catch { return new Response(null, { status: 404 }); }
  const headers = new Headers({ 'Content-Type': types[name.split('.').at(-1)!], 'Content-Length': String(bytes.length), 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  const range = request.headers.get('Range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    let start = match?.[1] ? Number(match[1]) : 0;
    let end = match?.[2] ? Number(match[2]) : bytes.length - 1;
    if (match && !match[1] && match[2]) { start = Math.max(0, bytes.length - Number(match[2])); end = bytes.length - 1; }
    if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= bytes.length) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.length}` } });
    end = Math.min(end, bytes.length - 1);
    headers.set('Content-Range', `bytes ${start}-${end}/${bytes.length}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers });
  }
  return new Response(new Uint8Array(bytes), { headers });
};
