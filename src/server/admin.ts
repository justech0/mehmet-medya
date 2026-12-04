import type { APIContext } from 'astro';
import { HttpError, fields, readForm } from './http';
import { csrfToken, verifyCsrf } from './security';
import { secret, dataDirectory, workService } from './runtime';
import { integer, validateWork, ValidationError } from './validation';
import { saveUpload } from './uploads';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';

export function adminCsrf(context: Pick<APIContext, 'locals'>) {
  if (!context.locals.session) throw new HttpError(401, 'Lütfen giriş yapın.');
  return csrfToken(context.locals.session.token, secret());
}
export async function adminForm(context: APIContext, max?: number) {
  const expected = adminCsrf(context);
  const input = fields(await readForm(context.request, max));
  if (typeof input.csrf !== 'string' || !verifyCsrf(input.csrf, context.locals.session!.token, secret()) || input.csrf !== expected) throw new HttpError(403, 'Formun süresi dolmuş olabilir. Sayfayı yenileyip tekrar deneyin.');
  return input;
}
export function displayError(error: unknown) {
  if (error instanceof HttpError || error instanceof ValidationError) return { status: error.status, message: error.message };
  if (error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY') return { status: 409, message: 'Bu kısa adres kullanılıyor. Başka bir kısa adres seçin.' };
  console.warn('admin_action_failed');
  return { status: 503, message: 'İşlem tamamlanamadı. Bilgileri kontrol edip tekrar deneyin.' };
}
export async function saveWorkForm(context: APIContext) {
  const input = await adminForm(context, 16 * 1024 * 1024);
  const id = input.id ? integer(String(input.id)) : undefined;
  const uploads = ['poster', 'preview'].map(kind => ({ kind, file: input[kind] })).filter(item => item.file instanceof File && item.file.size > 0) as { kind: string; file: File }[];
  const metadata = { ...input };
  // Validate all text before writing files. Actual paths replace these placeholders.
  for (const { kind } of uploads) metadata[`${kind}_path`] = `/media/${'0'.repeat(32)}.${kind === 'poster' ? 'webp' : 'mp4'}`;
  const work = validateWork(metadata);
  const written: string[] = [];
  try {
    for (const { kind, file } of uploads) {
      const path = await saveUpload(file, kind, dataDirectory());
      written.push(path);
      if (kind === 'poster') work.poster_path = path;
      else work.preview_path = path;
    }
    return await workService().save(work, id);
  } catch (error) {
    for (const path of written) await unlink(join(dataDirectory(), 'media', path.split('/').at(-1)!)).catch(() => {});
    throw error;
  }
}
