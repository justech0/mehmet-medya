import { randomBytes } from 'node:crypto';
import type { Repository } from './repository';
import { verifyPassword } from './password.mjs';
import { hashIp, requireSecret, seal, unseal, sessionId } from './security';
import { HttpError } from './http';
import { email } from './validation';

type AuthRepository = Pick<Repository, 'consumeLimit' | 'adminByEmail' | 'createSession' | 'session' | 'deleteSession'>;
export class Auth {
  constructor(private repo: AuthRepository, private secret: string, private verify = verifyPassword) { requireSecret(secret); }
  async login(address: string, password: string, ip: string) {
    if (!await this.repo.consumeLimit('login', hashIp(ip, this.secret), 5, 900)) throw new HttpError(429, 'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.');
    if (!email(address) || !password || password.length > 256) throw new HttpError(401, 'E-posta veya şifre hatalı.');
    const admin = await this.repo.adminByEmail(address.toLowerCase());
    const valid = await this.verify(admin?.password_hash, password);
    if (!valid || !admin) throw new HttpError(401, 'E-posta veya şifre hatalı.');
    const token = randomBytes(32).toString('hex');
    await this.repo.createSession(sessionId(token), admin.id, new Date(Date.now() + 8 * 3600_000));
    return seal(token, this.secret);
  }
  async resolve(cookie?: string) {
    const token = unseal(cookie, this.secret);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    const session = await this.repo.session(sessionId(token));
    return session ? { ...session, token } : null;
  }
  async logout(cookie?: string) {
    const token = unseal(cookie, this.secret);
    if (token && /^[a-f0-9]{64}$/.test(token)) await this.repo.deleteSession(sessionId(token));
  }
}
