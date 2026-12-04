import type { Repository } from './repository';
import { hashIp } from './security';
import { text, validateContact, type Fields } from './validation';
import { HttpError } from './http';
import type { ContactInput } from './types';

export async function submitContact(input: Fields, ip: string, secret: string,
  repo: Pick<Repository, 'consumeLimit' | 'saveMessage'>,
  notify: (input: ContactInput, id: number) => Promise<boolean>) {
  const ipHash = hashIp(ip, secret);
  if (!await repo.consumeLimit('contact', ipHash, 3, 900)) throw new HttpError(429, 'Çok fazla gönderim. 15 dakika sonra tekrar deneyin.');
  if (text(input, 'website', 200)) return 'ignored';
  const message = validateContact(input);
  const id = await repo.saveMessage(message, ipHash);
  await notify(message, id);
  return 'saved';
}
