import type { APIContext } from 'astro';
import { fields, readForm, sameOrigin, HttpError } from './http';
import { ValidationError } from './validation';
import { submitContact } from './contact';
import { repository, secret, notify } from './runtime';
import { clientIp } from './client-ip';

export async function contactAction(context: Pick<APIContext, 'request' | 'clientAddress'>) {
  let values: Record<string, FormDataEntryValue> = {};
  try {
    sameOrigin(context.request, process.env.SITE_ORIGIN);
    values = fields(await readForm(context.request));
    await submitContact(values, clientIp(context.request, context.clientAddress), secret(), repository(), notify);
    return { status: 200, saved: true, message: 'Mesajınız kaydedildi. Teşekkür ederiz.', values: {} };
  } catch (error) {
    const known = error instanceof HttpError || error instanceof ValidationError;
    if (!known) console.warn('contact_save_failed');
    return { status: known ? error.status : 503, saved: false,
      message: known ? error.message : 'Mesajınız kaydedilemedi. Lütfen tekrar deneyin veya WhatsApp üzerinden ulaşın.', values };
  }
}
