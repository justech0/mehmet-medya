import { ValidationError } from './validation';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function readForm(request: Request, maximum = 24 * 1024): Promise<FormData> {
  const type = request.headers.get('Content-Type') || '';
  if (!/^(application\/x-www-form-urlencoded|multipart\/form-data)(;|$)/i.test(type)) throw new HttpError(415, 'Form biçimi desteklenmiyor.');
  const length = Number(request.headers.get('Content-Length'));
  if (length > maximum) throw new HttpError(413, 'Gönderi çok büyük.');
  const reader = request.body?.getReader();
  if (!reader) throw new ValidationError('Form boş.');
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maximum) { await reader.cancel(); throw new HttpError(413, 'Gönderi çok büyük.'); }
    chunks.push(value);
  }
  try { return await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': type } }).formData(); }
  catch { throw new ValidationError('Form okunamadı.'); }
}
export function fields(form: FormData) {
  const result: Record<string, FormDataEntryValue> = Object.create(null);
  for (const [key, value] of form) {
    if (Object.hasOwn(result, key)) throw new ValidationError('Tekrarlanan form alanı.');
    result[key] = value;
  }
  return result;
}
export function sameOrigin(request: Request, configuredOrigin?: string) {
  const expected = configuredOrigin || new URL(request.url).origin;
  if (request.headers.get('Origin') !== expected) throw new HttpError(403, 'Bu kaynaktan gönderi kabul edilmiyor.');
}
