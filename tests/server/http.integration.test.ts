import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const base = 'http://127.0.0.1:4337';
const jar = new Map<string, string>();
let child: ChildProcess;
let startup = '';
async function request(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set('Origin', headers.get('Origin') || base);
  headers.set('Cookie', [...jar].map(([name, value]) => `${name}=${value}`).join('; '));
  const response = await fetch(base + path, { ...options, headers, redirect: 'manual' });
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(';')[0];
    const index = pair.indexOf('=');
    jar.set(pair.slice(0, index), pair.slice(index + 1));
  }
  return response;
}
function csrf(html: string) {
  const token = /name="csrf"[^>]*value="([^"]+)"/.exec(html)?.[1];
  if (!token) throw new Error('CSRF field missing from rendered form');
  return token;
}
beforeAll(async () => {
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'development' };
  // Astro deliberately omits its request middleware inside a Vitest process.
  delete env.VITEST;
  child = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--ignore-lock', '--config', 'tests/browser/astro.config.mjs', '--host', '127.0.0.1', '--port', '4337'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  child.stdout?.on('data', data => { startup = (startup + data).slice(-4000); });
  child.stderr?.on('data', data => { startup = (startup + data).slice(-4000); });
  for (let retry = 0; retry < 150; retry++) {
    try { const response = await fetch(base + '/admin'); if (response.ok) return; if (retry === 149) startup += ` HTTP ${response.status}: ${(await response.text()).slice(0, 600)}`; }
    catch (error) { if (retry === 149) startup += ` Fetch: ${String(error)}`; }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Test server failed to start: ${startup}`);
}, 20000);
afterAll(() => { child?.kill(); });

describe('HTTP workflow with isolated in-memory runtime', () => {
  it('protects admin routes and blocks foreign origins', async () => {
    const response = await request('/admin/works');
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/admin');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    const denied = await request('/admin', { method: 'POST', headers: { Origin: 'https://evil.test' }, body: new URLSearchParams() });
    expect(denied.status).toBe(403);
  });
  it('checks login CSRF, issues a secure cookie and authenticates subsequent requests', async () => {
    let response = await request('/admin');
    const token = csrf(await response.text());
    expect(response.headers.getSetCookie().join(';')).toMatch(/Secure/);
    expect(response.headers.getSetCookie().join(';')).toMatch(/HttpOnly/);
    response = await request('/admin', { method: 'POST', body: new URLSearchParams({ csrf: 'bad', email: 'test@example.test', password: 'browser-fixture' }) });
    expect(response.status).toBe(403);
    // Failed forms rotate the pre-auth challenge.
    const freshToken = csrf(await response.text());
    expect(freshToken).not.toBe(token);
    response = await request('/admin', { method: 'POST', body: new URLSearchParams({ csrf: freshToken, email: 'test@example.test', password: 'browser-fixture' }) });
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/admin/works');
    expect((await request('/admin/works')).status).toBe(200);
  });
  it('validates contact submission, stores it without SMTP and safely renders the inbox', async () => {
    const input = { name: 'Türkçe Test', email: 'test@example.test', phone: '', company: '', service: 'video', message: '<script>alert(1)</script>', website: '' };
    let response = await request('/iletisim', { method: 'POST', body: new URLSearchParams(input) });
    expect(response.status).toBe(400);
    expect(await response.text()).toContain('Türkçe Test');
    response = await request('/iletisim', { method: 'POST', body: new URLSearchParams({ ...input, kvkk_consent: 'on' }) });
    expect(response.status).toBe(303);
    response = await request('/admin/messages');
    const html = await response.text();
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
    response = await request('/admin/messages', { method: 'POST', body: new URLSearchParams({ csrf: csrf(html), id: '1' }) });
    expect(response.status).toBe(303);
    expect(await (await request('/admin/messages')).text()).toContain('Okundu');
  });
  it('adds a draft with a content-verified upload, publishes, reorders and deletes it', async () => {
    let response = await request('/admin/works');
    let token = csrf(await response.text());
    const input = { csrf: token, slug: 'test-is', title: 'Test işi', client: 'Test', category: 'reklam', year: '2026', summary: 'Açıklama', credits: 'Ekip', duration_s: '8', sort_order: '0', poster_path: '', preview_path: '', video_url: '' };
    response = await request('/admin/works', { method: 'POST', body: new URLSearchParams({ ...input, csrf: 'bad' }) });
    expect(response.status).toBe(403);
    const form = new FormData();
    for (const [key, value] of Object.entries(input)) form.set(key, value);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=', 'base64');
    form.set('poster', new File([png], '../poster.php', { type: 'application/octet-stream' }));
    response = await request('/admin/works', { method: 'POST', body: form });
    expect(response.status).toBe(303);
    expect(await (await request('/api/works')).json()).toEqual([]);
    const html = await (await request('/admin/works?id=1')).text();
    token = csrf(html);
    const poster = /name="poster_path"[^>]*value="([^"]+)"/.exec(html)![1];
    expect(poster).toMatch(/^\/media\/[a-f0-9]{32}\.png$/);
    response = await request(poster, { headers: { Range: 'bytes=0-7' } });
    expect(response.status).toBe(206);
    expect((await response.arrayBuffer()).byteLength).toBe(8);
    response = await request('/admin/works', { method: 'POST', body: new URLSearchParams({ ...input, csrf: token, id: '1', poster_path: poster, sort_order: '4', is_published: 'on' }) });
    expect(response.status).toBe(303);
    expect(await (await request('/api/works')).json()).toMatchObject([{ slug: 'test-is', is_published: 1, sort_order: 4 }]);
    response = await request('/admin/works?action=delete', { method: 'POST', body: new URLSearchParams({ csrf: token, id: '1' }) });
    expect(response.status).toBe(303);
    expect(await (await request('/api/works')).json()).toEqual([]);
  });
  it('requires a POST with CSRF to revoke the session', async () => {
    const html = await (await request('/admin/logout')).text();
    expect((await request('/admin/works')).status).toBe(200);
    const response = await request('/admin/logout', { method: 'POST', body: new URLSearchParams({ csrf: csrf(html) }) });
    expect(response.status).toBe(303);
    expect((await request('/admin/works')).headers.get('Location')).toBe('/admin');
  });
  it('rate-limits login attempts across requests', async () => {
    let status = 0;
    for (let attempt = 0; attempt < 5; attempt++) {
      const html = await (await request('/admin')).text();
      const response = await request('/admin', { method: 'POST', body: new URLSearchParams({ csrf: csrf(html), email: 'test@example.test', password: 'wrong' }) });
      status = response.status;
    }
    expect(status).toBe(429); // successful login already consumed one attempt
  });
});
