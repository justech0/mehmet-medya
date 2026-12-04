import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { Auth } from '../../src/server/auth';
import { sessionId, unseal } from '../../src/server/security';
import { submitContact } from '../../src/server/contact';
import { createNotifier } from '../../src/server/email';
import { WorkService, Snapshot } from '../../src/server/works';
import { inspectUpload } from '../../src/server/uploads';
import { hashPassword, verifyPassword } from '../../src/server/password.mjs';

const secret = randomBytes(48).toString('hex');
const contact = { name: 'Test', email: 'test@example.test', phone: '', company: '', service: 'video', message: 'Test mesajı', kvkk_consent: 'on' };
const draft = { id: 1, slug: 'taslak', title: 'Taslak', is_published: 0 };
const published = { id: 2, slug: 'yayin', title: 'Yayın', is_published: 1 };

describe('auth service with in-memory repository', () => {
  function setup() {
    const sessions = new Map();
    const repo = { consumeLimit: vi.fn().mockResolvedValue(true), adminByEmail: vi.fn().mockResolvedValue({ id: 7, password_hash: 'hash' }), createSession: vi.fn(async (id, admin_id, expires_at) => { sessions.set(id, { admin_id, expires_at }); }), session: vi.fn(async id => sessions.get(id)), deleteSession: vi.fn(async id => { sessions.delete(id); }) };
    const verify = vi.fn().mockResolvedValue(true);
    return { repo, verify, auth: new Auth(repo, secret, verify), sessions };
  }
  it('rotates sessions, stores only a digest and revokes on logout', async () => {
    const { auth, sessions } = setup();
    const first = await auth.login('test@example.test', 'test input', '127.0.0.1');
    const second = await auth.login('test@example.test', 'test input', '127.0.0.1');
    expect(first).not.toBe(second);
    const raw = unseal(first, secret)!;
    expect(raw).toMatch(/^[a-f0-9]{64}$/);
    expect(sessions.has(raw)).toBe(false);
    expect(sessions.has(sessionId(raw))).toBe(true);
    expect((await auth.resolve(first))?.admin_id).toBe(7);
    await auth.logout(first);
    expect(await auth.resolve(first)).toBeNull();
  });
  it('rejects tampering, missing users, invalid passwords and rate-limited requests', async () => {
    const { auth, verify, repo } = setup();
    expect(await auth.resolve('bad')).toBeNull();
    repo.consumeLimit.mockResolvedValueOnce(false);
    await expect(auth.login('test@example.test', 'x', 'ip')).rejects.toMatchObject({ status: 429 });
    expect(repo.adminByEmail).not.toHaveBeenCalled();
    verify.mockResolvedValueOnce(false);
    await expect(auth.login('test@example.test', 'x', 'ip')).rejects.toMatchObject({ status: 401 });
    repo.adminByEmail.mockResolvedValueOnce(undefined);
    await expect(auth.login('missing@example.test', 'x', 'ip')).rejects.toMatchObject({ status: 401 });
    expect(repo.createSession).not.toHaveBeenCalled();
  });
  it('uses argon2id and verifies without leaking errors', async () => {
    const password = randomBytes(24).toString('hex');
    const hash = await hashPassword(password);
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, password)).toBe(true);
    expect(await verifyPassword(hash, 'wrong')).toBe(false);
    expect(await verifyPassword('malformed', 'input')).toBe(false);
  });
});

describe('contact persistence and notification', () => {
  function setup() {
    return { repo: { consumeLimit: vi.fn().mockResolvedValue(true), saveMessage: vi.fn().mockResolvedValue(1) }, notify: vi.fn().mockResolvedValue(false) };
  }
  it('keeps the saved message when SMTP is unavailable', async () => {
    const { repo, notify } = setup();
    await expect(submitContact(contact, 'ip', secret, repo, notify)).resolves.toBe('saved');
    expect(repo.saveMessage).toHaveBeenCalledOnce();
    expect(notify).toHaveBeenCalledOnce();
  });
  it('does not send mail if DB fails', async () => {
    const { repo, notify } = setup();
    repo.saveMessage.mockRejectedValue(new Error('offline'));
    await expect(submitContact(contact, 'ip', secret, repo, notify)).rejects.toThrow();
    expect(notify).not.toHaveBeenCalled();
  });
  it('rejects spam, missing consent and excess submissions before persistence', async () => {
    const { repo, notify } = setup();
    expect(await submitContact({ ...contact, website: 'spam' }, 'ip', secret, repo, notify)).toBe('ignored');
    await expect(submitContact({ ...contact, kvkk_consent: '' }, 'ip', secret, repo, notify)).rejects.toMatchObject({ status: 400 });
    repo.consumeLimit.mockResolvedValue(false);
    await expect(submitContact(contact, 'ip', secret, repo, notify)).rejects.toMatchObject({ status: 429 });
    expect(repo.saveMessage).not.toHaveBeenCalled();
  });
  it('logs a safe event for missing or failing SMTP without PII/secrets', async () => {
    const log = vi.fn();
    const sendMail = vi.fn().mockRejectedValue(new Error('sensitive transport error'));
    expect(await createNotifier({}, log, () => ({ sendMail }))(contact as never, 1)).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
    const env = { SMTP_HOST: 'smtp.test', SMTP_PORT: '465', SMTP_USER: 'test@example.test', SMTP_PASSWORD: randomBytes(24).toString('hex'), SMTP_FROM: 'test@example.test', SMTP_TO: 'test@example.test' };
    expect(await createNotifier(env, log, () => ({ sendMail }))(contact as never, 1)).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain(env.SMTP_PASSWORD);
    expect(JSON.stringify(log.mock.calls)).not.toContain('sensitive transport error');
    expect(sendMail.mock.calls[0][0]).toMatchObject({ disableFileAccess: true, disableUrlAccess: true });
  });
});

describe('published work snapshot', () => {
  it('refreshes on save/delete and never exposes drafts in fallback', async () => {
    const repo = { works: vi.fn().mockResolvedValue([published]), saveWork: vi.fn(), deleteWork: vi.fn(), withWorkLock: async (action: (repo: unknown) => Promise<unknown>) => action(repo) };
    const snapshot = { write: vi.fn(), read: vi.fn().mockResolvedValue([published, draft]) };
    const service = new WorkService(repo as never, snapshot as never);
    await service.save({} as never);
    await service.remove(2);
    expect(snapshot.write).toHaveBeenCalledTimes(2);
    repo.works.mockRejectedValue(new Error('offline'));
    expect(await service.published()).toEqual([published]);
  });
  it('atomically writes valid JSON in a path with spaces and Turkish characters', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'medya Türkçe '));
    try {
      const snapshot = new Snapshot(directory);
      await snapshot.write([published] as never);
      expect(await snapshot.read()).toEqual([published]);
      expect(JSON.parse(await readFile(join(directory, 'works.json'), 'utf8'))).toEqual([published]);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});

describe('uploads', () => {
  it('rejects empty/oversized files and disguised executable content', async () => {
    await expect(inspectUpload(new Uint8Array(), 'poster')).rejects.toMatchObject({ status: 400 });
    await expect(inspectUpload(new Uint8Array(10 * 1024 * 1024 + 1), 'preview')).rejects.toMatchObject({ status: 400 });
    await expect(inspectUpload(new TextEncoder().encode('<script>alert(1)</script>'), 'poster')).rejects.toMatchObject({ status: 400 });
  });
});
