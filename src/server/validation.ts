import type { ContactInput, WorkInput } from './types';

export class ValidationError extends Error { status = 400; }
export type Fields = Record<string, FormDataEntryValue | undefined>;
export function text(fields: Fields, key: string, max: number, required = false): string {
  const value = fields[key] ?? '';
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) throw new ValidationError(`${key}: geçersiz değer.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ValidationError(`${key}: bu alan gerekli.`);
  return trimmed;
}
export function email(value: string) { return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value); }
export function integer(value: string, min = 1, max = 4294967295) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < min || Number(value) > max) throw new ValidationError('Geçersiz sayı.');
  return Number(value);
}
export function validateContact(fields: Fields): ContactInput {
  const result = { name: text(fields, 'name', 100, true), email: text(fields, 'email', 254, true).toLowerCase(), phone: text(fields, 'phone', 30), company: text(fields, 'company', 160), service: text(fields, 'service', 16, true), message: text(fields, 'message', 5000, true), kvkk_consent: 1 };
  if (!email(result.email) || !['video', 'sosyal', 'web'].includes(result.service) || fields.kvkk_consent !== 'on') throw new ValidationError('E-posta, hizmet ve KVKK onayını kontrol edin.');
  if (result.phone && !/^[+()\d\s.-]{5,30}$/.test(result.phone)) throw new ValidationError('Telefon numarasını kontrol edin.');
  return result;
}
export const mediaPattern = /^\/media\/[a-f0-9]{32}\.(?:avif|webp|jpg|png|mp4|webm)$/;
export function validateWork(fields: Fields): WorkInput {
  const slug = text(fields, 'slug', 160, true);
  const category = text(fields, 'category', 16, true);
  const poster_path = text(fields, 'poster_path', 255, true);
  const preview_path = text(fields, 'preview_path', 255);
  const video_url = text(fields, 'video_url', 500);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !['reklam', 'drone', 'sosyal', 'web'].includes(category)) throw new ValidationError('Kısa adres veya kategori geçersiz.');
  if (!mediaPattern.test(poster_path) || !/\.(avif|webp|jpg|png)$/.test(poster_path) || (preview_path && (!mediaPattern.test(preview_path) || !/\.(mp4|webm)$/.test(preview_path)))) throw new ValidationError('Poster/önizlemeyi panelden yükleyin.');
  if (video_url) {
    let url: URL;
    try { url = new URL(video_url); } catch { throw new ValidationError('Video bağlantısı geçersiz.'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !['youtube.com', 'www.youtube.com', 'youtu.be', 'vimeo.com', 'www.vimeo.com'].includes(url.hostname)) throw new ValidationError('HTTPS YouTube veya Vimeo bağlantısı kullanın.');
  }
  return { slug, category, poster_path, preview_path, video_url, title: text(fields, 'title', 200, true), client: text(fields, 'client', 200, true), year: integer(text(fields, 'year', 4, true), 1900, 2100), summary: text(fields, 'summary', 5000, true), credits: text(fields, 'credits', 5000), duration_s: integer(text(fields, 'duration_s', 4, true), 1, 3600), sort_order: integer(text(fields, 'sort_order', 10, true), 0), is_published: fields.is_published === 'on' ? 1 : 0 };
}
