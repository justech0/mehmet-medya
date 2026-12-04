import { mkdir, readFile, rename, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import type { Work, WorkInput } from './types';
import type { Repository } from './repository';

export class Snapshot {
  constructor(private directory: string) {}
  async write(works: Work[]) {
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    const target = join(this.directory, 'works.json');
    const temporary = join(this.directory, `works-${randomBytes(16).toString('hex')}.tmp`);
    try {
      await writeFile(temporary, JSON.stringify(works.filter(work => work.is_published)), { mode: 0o600, flag: 'wx' });
      await rename(temporary, target);
    } finally { await unlink(temporary).catch(() => {}); }
  }
  async read(): Promise<Work[]> {
    try {
      const data = JSON.parse(await readFile(join(this.directory, 'works.json'), 'utf8'));
      if (!Array.isArray(data)) return [];
      return data.filter(work => work && typeof work.id === 'number' && typeof work.slug === 'string' && work.is_published === 1);
    } catch { return []; }
  }
}

export class WorkService {
  constructor(private repo: Pick<Repository, 'works' | 'saveWork' | 'deleteWork' | 'withWorkLock'>, private snapshot: Snapshot) {}
  private async change(action: (repo: Repository) => Promise<unknown>) {
    return this.repo.withWorkLock(async repo => {
      const id = await action(repo);
      try { await this.snapshot.write(await repo.works(true)); return { id, snapshotUpdated: true }; }
      catch { console.warn('works_snapshot_failed'); return { id, snapshotUpdated: false }; }
    });
  }
  save(input: WorkInput, id?: number) { return this.change(repo => repo.saveWork(input, id)); }
  remove(id: number) { return this.change(repo => repo.deleteWork(id)); }
  async published() {
    try { return await this.repo.works(true); }
    catch { console.warn('works_database_fallback'); return (await this.snapshot.read()).filter(work => work.is_published === 1); }
  }
}
