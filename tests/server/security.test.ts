import { randomBytes } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { seal, unseal, csrfToken, verifyCsrf, hashIp, sessionOptions, securityHeaders } from '../../src/server/security';
import { validateContact, validateWork, ValidationError } from '../../src/server/validation';
import { readForm } from '../../src/server/http';

const secret = randomBytes(48).toString('hex');
const contact = { name: 'İletişim testi', email: 'test@example.test', phone: '', company: '', service: 'video', message: 'Bir çekim hakkında görüşmek istiyorum.', kvkk_consent: 'on' };
const work = { slug: 'ornek-is', title: 'Örnek iş', client: 'Test', category: 'reklam', year: '2026', summary: 'Açıklama', credits: '', poster_path: '/media/' + 'a'.repeat(32) + '.webp', preview_path: '', video_url: '', duration_s: '8', sort_order: '0', is_published: 'on' };

describe('authentication primitives', () => {
  it('rejects missing/short secrets', () => { expect(() => seal('x', '')).toThrow(); });
  it('rejects tampered signed values and a different signing key', () => {
    const value = seal('session', secret);
    expect(unseal(value, secret)).toBe('session');
    expect(unseal(value + 'x', secret)).toBeNull();
    expect(unseal(value, randomBytes(48).toString('hex'))).toBeNull();
  });
  it('binds CSRF to the current session and checks equality', () => {
    const token = csrfToken('session-a', secret);
    expect(verifyCsrf(token, 'session-a', secret)).toBe(true);
    expect(verifyCsrf(token, 'session-b', secret)).toBe(false);
    expect(verifyCsrf('', 'session-a', secret)).toBe(false);
  });
  it('uses Secure, HttpOnly, Strict, host-only cookies', () => {
    expect(sessionOptions).toMatchObject({ secure: true, httpOnly: true, sameSite: 'strict', path: '/' });
    expect(sessionOptions).not.toHaveProperty('domain');
  });
  it('hashes IPs with a secret and separates scopes', () => {
    expect(hashIp('127.0.0.1', secret)).not.toContain('127.0.0.1');
    expect(hashIp('127.0.0.1', secret)).not.toBe(hashIp('127.0.0.2', secret));
  });
  it('sets restrictive security headers', () => {
    const h = securityHeaders();
    expect(h['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(h['Content-Security-Policy']).toContain("object-src 'none'");
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });
});

describe('input validation', () => {
  it('accepts Turkish text and requires consent/email/service', () => {
    expect(validateContact(contact).name).toBe(contact.name);
    for (const patch of [{ kvkk_consent: '' }, { email: 'bad' }, { email: 'a@b.test\r\nBcc:x@y.test' }, { service: 'other' }, { message: 'x'.repeat(5001) }]) {
      expect(() => validateContact({ ...contact, ...patch })).toThrow(ValidationError);
    }
  });
  it('validates work metadata, safe upload paths and video hosts', () => {
    expect(validateWork(work).is_published).toBe(1);
    for (const patch of [{ slug: '../x' }, { category: 'other' }, { year: 'NaN' }, { duration_s: '-1' }, { poster_path: '/media/../secret' }, { video_url: 'javascript:alert(1)' }, { video_url: 'https://youtube.com.evil.test/x' }]) {
      expect(() => validateWork({ ...work, ...patch })).toThrow(ValidationError);
    }
  });
  it('enforces streamed body limits even without Content-Length', async () => {
    const request = new Request('https://site.test', { method: 'POST', body: 'x'.repeat(100), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    await expect(readForm(request, 10)).rejects.toMatchObject({ status: 413 });
  });
});
