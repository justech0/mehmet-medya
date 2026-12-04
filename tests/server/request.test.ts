import { describe, it, expect, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { clientIp } from '../../src/server/client-ip';
import { sameOrigin, fields } from '../../src/server/http';
import { equal, securityHeaders } from '../../src/server/security';
import { Repository } from '../../src/server/repository';

describe('request security', () => {
  it('ignores spoofable forwarding headers unless the connecting proxy is explicitly trusted', () => {
    const request = new Request('https://site.test', { headers: { 'X-Forwarded-For': '198.51.100.1, 203.0.113.1', 'X-Real-IP': '198.51.100.2' } });
    expect(clientIp(request, '127.0.0.1', {})).toBe('127.0.0.1');
    expect(clientIp(request, '127.0.0.1', { TRUSTED_PROXY_IPS: '127.0.0.1' })).toBe('203.0.113.1');
    expect(clientIp(request, '192.0.2.1', { TRUSTED_PROXY_IPS: '127.0.0.1' })).toBe('192.0.2.1');
  });
  it('rejects missing/foreign origin and duplicate security fields', () => {
    expect(() => sameOrigin(new Request('https://site.test'), 'https://site.test')).toThrow();
    expect(() => sameOrigin(new Request('https://site.test', { headers: { Origin: 'https://evil.test' } }), 'https://site.test')).toThrow();
    expect(() => sameOrigin(new Request('https://site.test', { headers: { Origin: 'https://site.test' } }), 'https://site.test')).not.toThrow();
    const form = new FormData(); form.append('csrf', 'a'); form.append('csrf', 'b');
    expect(() => fields(form)).toThrow();
  });
  it('compares arbitrary UTF-8 tokens without throwing', () => {
    expect(equal('a'.repeat(64), 'ğ'.repeat(64))).toBe(false);
  });
  it('does not weaken production CSP for Vite development needs', () => {
    expect(securityHeaders()['Content-Security-Policy']).not.toContain('unsafe-inline');
  });
  it('looks up sessions only while unexpired', async () => {
    const execute = vi.fn().mockResolvedValue([[], []]);
    const repo = new Repository({ execute } as never);
    expect(await repo.session(randomBytes(32).toString('hex'))).toBeUndefined();
    expect(execute.mock.calls[0][0]).toContain('expires_at > UTC_TIMESTAMP(3)');
  });
});
