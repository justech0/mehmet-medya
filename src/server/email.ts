import nodemailer from 'nodemailer';
import type { ContactInput } from './types';
import { email } from './validation';

type Sender = { sendMail: (options: object) => Promise<unknown> };
export function createNotifier(env: Record<string, string | undefined> = process.env,
  log: (event: string) => void = console.warn,
  transport: (options: object) => Sender = nodemailer.createTransport) {
  return async (input: ContactInput, id: number) => {
    const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass, SMTP_FROM: from, SMTP_TO: to } = env;
    const port = Number(env.SMTP_PORT || 465);
    if (!host || !user || !pass || !from || !to || !email(from) || !email(to) || ![465, 587].includes(port)) {
      log(`smtp_unconfigured message_id=${id}`);
      return false;
    }
    try {
      const sender = transport({ host, port, secure: port === 465, requireTLS: true,
        auth: { user, pass }, connectionTimeout: 5000, greetingTimeout: 5000,
        socketTimeout: 8000, dnsTimeout: 5000, logger: false, debug: false });
      await sender.sendMail({ from, to, replyTo: input.email,
        subject: 'Mehmet Medya — Yeni iletişim mesajı',
        text: `Mesaj #${id}\nAd: ${input.name}\nE-posta: ${input.email}\nTelefon: ${input.phone}\nFirma: ${input.company}\nHizmet: ${input.service}\n\n${input.message}`,
        disableFileAccess: true, disableUrlAccess: true });
      return true;
    } catch {
      log(`smtp_failed message_id=${id}`);
      return false;
    }
  };
}
