import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = '__Host-mm-session';
export const LOGIN_COOKIE = '__Host-mm-login';
export const sessionOptions = { path: '/', secure: true, httpOnly: true, sameSite: 'strict' as const };
export function requireSecret(secret: string) {
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('Session configuration missing');
  return secret;
}
function mac(value: string, secret: string) { return createHmac('sha256', requireSecret(secret)).update(value).digest('hex'); }
export function equal(a: string, b: string) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}
export function seal(value: string, secret: string) { return `${value}.${mac(value, secret)}`; }
export function unseal(value: string | undefined, secret: string): string | null {
  if (!value || value.length > 512) return null;
  const index = value.lastIndexOf('.');
  if (index < 1) return null;
  const payload = value.slice(0, index);
  return equal(value.slice(index + 1), mac(payload, secret)) ? payload : null;
}
export function csrfToken(session: string, secret: string) { return mac(`csrf:${session}`, secret); }
export function verifyCsrf(token: string, session: string, secret: string) { return equal(token, csrfToken(session, secret)); }
export function hashIp(ip: string, secret: string) { return mac(`ip:${ip}`, secret); }
export function sessionId(token: string) { return createHash('sha256').update(token).digest('hex'); }
export function securityHeaders(dev = false): Record<string, string> {
  return {
    'Content-Security-Policy': ["default-src 'self'", `script-src 'self'${dev ? " 'unsafe-inline'" : ''}`, `style-src 'self'${dev ? " 'unsafe-inline'" : ''}`, "img-src 'self' data:", "font-src 'self'", "media-src 'self'", `connect-src 'self'${dev ? ' ws: wss:' : ''}`, 'frame-src https://www.youtube-nocookie.com https://player.vimeo.com', "frame-ancestors 'none'", "form-action 'self'", "base-uri 'none'", "object-src 'none'"].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  };
}
