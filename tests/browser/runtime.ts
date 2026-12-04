import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Auth } from '../../src/server/auth';
import { Snapshot, WorkService } from '../../src/server/works';
import { createNotifier } from '../../src/server/email';
import type { ContactInput, Work, WorkInput, Message } from '../../src/server/types';

const key = randomBytes(48).toString('hex');
const sessions = new Map<string, { admin_id: number; expires_at: Date }>();
const works: Work[] = [];
const messages: Message[] = [];
const limits = new Map<string, number>();
const repo = {
  async consumeLimit(scope: string, ip: string, maximum: number) {
    const count = (limits.get(scope + ip) ?? 0) + 1;
    limits.set(scope + ip, count);
    return count <= maximum;
  },
  async adminByEmail(email: string) { return email === 'test@example.test' ? { id: 1, email, password_hash: 'fixture' } : undefined; },
  async createSession(id: string, admin_id: number, expires_at: Date) { sessions.set(id, { admin_id, expires_at }); },
  async session(id: string) { const session = sessions.get(id); return session && session.expires_at > new Date() ? session : undefined; },
  async deleteSession(id: string) { sessions.delete(id); },
  async works(published = false) { return works.filter(work => !published || work.is_published).sort((a,b) => a.sort_order - b.sort_order); },
  async saveWork(input: WorkInput, id?: number) {
    if (works.some(work => work.slug === input.slug && work.id !== id)) throw Object.assign(new Error('duplicate'), { code: 'ER_DUP_ENTRY' });
    const existing = works.find(work => work.id === id);
    if (existing) Object.assign(existing, input);
    else works.push({ ...input, id: works.reduce((max, work) => Math.max(max, work.id), 0) + 1 });
    return existing?.id ?? works.at(-1)!.id;
  },
  async deleteWork(id: number) { const index = works.findIndex(work => work.id === id); if (index >= 0) works.splice(index, 1); },
  async withWorkLock<T>(action: (repo: unknown) => Promise<T>) { return action(repo); },
  async saveMessage(input: ContactInput) { const id = messages.length + 1; messages.push({ ...input, id, is_read: 0, created_at: new Date() }); return id; },
  async messages() { return messages; },
  async markRead(id: number) { const message = messages.find(message => message.id === id); if (message) message.is_read = 1; },
};
export function secret() { return key; }
export function dataDirectory() { return fileURLToPath(new URL('../../.cache/browser-data/', import.meta.url)); }
export function repository() { return repo; }
// Test server only: synthetic credential accepted by the injected verifier.
export function auth() { return new Auth(repo as never, key, async (_hash: string, password: string) => password === 'browser-fixture'); }
export function snapshot() { return new Snapshot(dataDirectory()); }
export function workService() { return new WorkService(repo as never, snapshot()); }
export const notify = createNotifier({});
