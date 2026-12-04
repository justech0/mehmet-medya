import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { Admin, ContactInput, Message, Work, WorkInput } from './types';

export class Repository {
  constructor(private db: Pool) {}
  async adminByEmail(email: string): Promise<Admin | undefined> {
    const [rows] = await this.db.execute<RowDataPacket[]>('SELECT id, email, password_hash FROM admins WHERE email = ?', [email]);
    return rows[0] as Admin | undefined;
  }
  async createSession(id: string, adminId: number, expires: Date) {
    await this.db.execute('INSERT INTO sessions (id, admin_id, expires_at) VALUES (?, ?, ?)', [id, adminId, expires]);
    await this.db.execute('UPDATE admins SET last_login_at = UTC_TIMESTAMP(3) WHERE id = ?', [adminId]);
  }
  async session(id: string): Promise<{ admin_id: number } | undefined> {
    const [rows] = await this.db.execute<RowDataPacket[]>('SELECT admin_id FROM sessions WHERE id = ? AND expires_at > UTC_TIMESTAMP(3)', [id]);
    return rows[0] as { admin_id: number } | undefined;
  }
  async deleteSession(id: string) { await this.db.execute('DELETE FROM sessions WHERE id = ?', [id]); }

  async consumeLimit(scope: string, ipHash: string, maximum: number, windowSeconds: number): Promise<boolean> {
    const c = await this.db.getConnection();
    try {
      await c.beginTransaction();
      await c.execute('INSERT IGNORE INTO rate_limits (scope, ip_hash, attempts, reset_at) VALUES (?, ?, 0, UTC_TIMESTAMP(3))', [scope, ipHash]);
      const [rows] = await c.execute<RowDataPacket[]>('SELECT attempts, reset_at > UTC_TIMESTAMP(3) AS active FROM rate_limits WHERE scope = ? AND ip_hash = ? FOR UPDATE', [scope, ipHash]);
      if (rows[0].active && rows[0].attempts >= maximum) { await c.commit(); return false; }
      if (!rows[0].active) {
        await c.execute('UPDATE rate_limits SET attempts = 1, reset_at = TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP(3)) WHERE scope = ? AND ip_hash = ?', [windowSeconds, scope, ipHash]);
      } else {
        await c.execute('UPDATE rate_limits SET attempts = attempts + 1 WHERE scope = ? AND ip_hash = ?', [scope, ipHash]);
      }
      if (scope === 'login') await c.execute('INSERT INTO login_attempts (ip_hash) VALUES (?)', [ipHash]);
      await c.commit();
      return true;
    } catch (error) { await c.rollback(); throw error; }
    finally { c.release(); }
  }

  async saveMessage(input: ContactInput, ipHash: string) {
    const [result] = await this.db.execute<ResultSetHeader>('INSERT INTO messages (name, email, phone, company, service, message, kvkk_consent, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [input.name, input.email, input.phone, input.company, input.service, input.message, input.kvkk_consent, ipHash]);
    return result.insertId;
  }
  async messages(before = 4294967295): Promise<Message[]> {
    const [rows] = await this.db.execute<RowDataPacket[]>('SELECT id, name, email, phone, company, service, message, kvkk_consent, is_read, created_at FROM messages WHERE id < ? ORDER BY id DESC LIMIT 50', [before]);
    return rows as Message[];
  }
  async markRead(id: number) { await this.db.execute('UPDATE messages SET is_read = TRUE WHERE id = ?', [id]); }
  async works(published = false): Promise<Work[]> {
    const sql = published
      ? 'SELECT * FROM works WHERE is_published = TRUE ORDER BY sort_order, id'
      : 'SELECT * FROM works ORDER BY sort_order, id';
    const [rows] = await this.db.execute<RowDataPacket[]>(sql);
    return rows as Work[];
  }
  async saveWork(work: WorkInput, id?: number) {
    const values = [work.slug, work.title, work.client, work.category, work.year, work.summary, work.credits, work.poster_path, work.preview_path, work.video_url, work.duration_s, work.sort_order, work.is_published];
    if (id) {
      const [result] = await this.db.execute<ResultSetHeader>('UPDATE works SET slug=?, title=?, client=?, category=?, year=?, summary=?, credits=?, poster_path=?, preview_path=?, video_url=?, duration_s=?, sort_order=?, is_published=? WHERE id=?', [...values, id]);
      if (!result.affectedRows) throw new Error('Work not found');
      return id;
    }
    const [result] = await this.db.execute<ResultSetHeader>('INSERT INTO works (slug,title,client,category,year,summary,credits,poster_path,preview_path,video_url,duration_s,sort_order,is_published) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', values);
    return result.insertId;
  }
  async deleteWork(id: number) { await this.db.execute('DELETE FROM works WHERE id = ?', [id]); }
  async withWorkLock<T>(action: (repo: Repository) => Promise<T>): Promise<T> {
    const c = await this.db.getConnection();
    let acquired = false;
    try {
      const [rows] = await c.execute<RowDataPacket[]>("SELECT GET_LOCK('mehmetmedya-works', 5) AS acquired");
      acquired = rows[0].acquired === 1;
      if (!acquired) throw new Error('Work lock unavailable');
      return await action(new Repository(c as unknown as Pool));
    } finally {
      if (acquired) await c.execute("SELECT RELEASE_LOCK('mehmetmedya-works')").catch(() => {});
      c.release();
    }
  }
}
