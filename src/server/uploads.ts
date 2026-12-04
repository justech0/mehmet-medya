import { fileTypeFromBuffer } from 'file-type';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ValidationError } from './validation';

export const uploadMaximum = 10 * 1024 * 1024;
export async function inspectUpload(bytes: Uint8Array, kind: string) {
  const maximum = kind === 'poster' ? 5 * 1024 * 1024 : uploadMaximum;
  if (!['poster', 'preview'].includes(kind) || !bytes.length || bytes.length > maximum) throw new ValidationError('Poster en fazla 5 MB, önizleme en fazla 10 MB olmalı.');
  let detected;
  try { detected = await fileTypeFromBuffer(bytes); } catch { /* truncated/invalid */ }
  const allowed = kind === 'poster' ? ['image/avif', 'image/webp', 'image/jpeg', 'image/png'] : ['video/mp4', 'video/webm'];
  if (!detected || !allowed.includes(detected.mime)) throw new ValidationError('Dosyanın içeriği desteklenen bir görsel veya video değil.');
  return detected;
}
export async function saveUpload(file: File, kind: string, directory: string) {
  if (file.size > uploadMaximum) throw new ValidationError('Dosya çok büyük.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = await inspectUpload(bytes, kind);
  const name = `${randomBytes(16).toString('hex')}.${detected.ext}`;
  const folder = join(directory, 'media');
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(join(folder, name), bytes, { flag: 'wx', mode: 0o600 });
  return `/media/${name}`;
}
