// F1 (pre-1.0): an advisory write lock per document across Chandelier servers on this machine. Two agents (or an
// agent and a pipeline) can share one Illustrator; each call already runs whole, but their calls can interleave in one
// document. After a call that writes, a server holds a lease on its working document (~/.chandelier/locks/<hash>.json:
// pid, tool, until = now + lease). Before a write to the same document, another server waits up to `wait` for the
// lease to end, then is refused (E_LOCKED, naming the holder). A lease of a process that is gone counts as free.
// Read-only tools never wait. CHANDELIER_LOCK=0 turns it off; CHANDELIER_LOCK_LEASE / CHANDELIER_LOCK_WAIT (s).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, renameSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chandelierDir } from './private-dir.js';

export interface Lease { key: string; doc: string; pid: number; server: string; tool: string; since: number; until: number }

/** Tools that never write to a document: they don't wait for a lease and don't take one. */
export const NO_LOCK = new Set(['document_info', 'find_items', 'get_items', 'get_tree', 'fonts', 'preview', 'preflight', 'tools', 'status', 'configure', 'selection', 'events']);

const alive = (pid: number): boolean => {
  if (pid === process.pid) return true;
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** "name:Poster" → Poster; a path → its file name */
export const docName = (key: string): string => key.startsWith('name:') ? key.slice(5) : key.split(/[\\/]/).pop() ?? key;

export class DocLock {
  readonly dir: string;
  readonly lease: number;
  readonly wait: number;
  private held = new Set<string>();
  constructor(o: { dir?: string; lease?: number; wait?: number; server?: string; pid?: number; now?: () => number; alive?: (pid: number) => boolean } = {}) {
    this.dir = o.dir ?? join(chandelierDir(), 'locks');
    this.lease = o.lease ?? 30_000;
    this.wait = o.wait ?? 10_000;
    this.server = o.server ?? '';
    this.pid = o.pid ?? process.pid;
    this.now = o.now ?? Date.now;
    this.alive = o.alive ?? alive;
  }
  private server: string;
  private pid: number;
  private now: () => number;
  private alive: (pid: number) => boolean;

  private file(key: string): string { return join(this.dir, createHash('sha1').update(key).digest('hex').slice(0, 16) + '.json'); }
  private read(key: string): Lease | null {
    try { const l = JSON.parse(readFileSync(this.file(key), 'utf8')) as Lease; return l.key === key ? l : null; } catch { return null; }
  }

  /** Another live process's unexpired lease on `key`, else null. */
  holder(key: string): Lease | null {
    const l = this.read(key);
    if (!l || l.pid === this.pid || l.until <= this.now() || !this.alive(l.pid)) return null;
    return l;
  }

  /** Wait (up to `wait`) until no one else holds `key`; returns the holder if it still does. */
  async acquire(key: string, step = 200): Promise<Lease | null> {
    const end = this.now() + this.wait;
    let h = this.holder(key);
    while (h && this.now() < end) { await sleep(Math.min(step, Math.max(1, end - this.now()))); h = this.holder(key); }
    return h;
  }

  /** Take or extend this process's lease on `key` after a write. Never throws. */
  hold(key: string, tool: string): void {
    try {
      // a call that reached this document without waiting (its first call, before the server knew the document) does
      // not take over another server's live lease: its next write waits for it
      if (this.holder(key)) return;
      mkdirSync(this.dir, { recursive: true, mode: 0o700 });
      const prev = this.read(key), t = this.now();
      const l: Lease = { key, doc: docName(key), pid: this.pid, server: this.server, tool, since: prev?.pid === this.pid ? prev.since : t, until: t + this.lease };
      const f = this.file(key), tmp = `${f}.${this.pid}`;
      writeFileSync(tmp, JSON.stringify(l), { mode: 0o600 });
      renameSync(tmp, f);
      this.held.add(key);
    } catch { /* advisory: a lock that can't be written doesn't stop the work */ }
  }

  /** Drop this process's leases (on exit), and leases left by processes that are gone. */
  releaseAll(): void {
    for (const key of this.held) { const l = this.read(key); if (l?.pid === this.pid) rmSync(this.file(key), { force: true }); }
    this.held.clear();
    try {
      for (const f of readdirSync(this.dir)) {
        if (!f.endsWith('.json')) continue;
        try { const l = JSON.parse(readFileSync(join(this.dir, f), 'utf8')) as Lease; if (!this.alive(l.pid)) rmSync(join(this.dir, f), { force: true }); } catch { /* skip */ }
      }
    } catch { /* no folder */ }
  }
}

/** The server's lock, from the environment (null when CHANDELIER_LOCK=0). */
export function lockFromEnv(env: Record<string, string | undefined> = process.env, server = ''): DocLock | null {
  if (/^(0|off|false|no)$/i.test(env.CHANDELIER_LOCK ?? '')) return null;
  const s = (v: string | undefined, d: number) => (v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) * 1000 : d);
  return new DocLock({ lease: s(env.CHANDELIER_LOCK_LEASE, 30_000), wait: s(env.CHANDELIER_LOCK_WAIT, 10_000), server });
}
