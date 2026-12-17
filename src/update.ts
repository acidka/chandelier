// Update notice (0.9.x, from photoshop-mcp): an `npx` install or the Claude Desktop bundle never learns that a newer
// chandelier-mcp is out. Once a day the server asks npm for the latest version (one GET of the package's public
// `latest` record, nothing sent but the request itself) and keeps the answer in ~/.chandelier/update.json; `status`
// and `doctor` say so when it is newer. CHANDELIER_UPDATE_CHECK=0 turns it off.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { VERSION } from './version.js';

export const DAY = 24 * 3600_000;
export const REGISTRY = 'https://registry.npmjs.org/chandelier-mcp/latest';
export const HOW = 'Claude Code plugin: /plugin marketplace update chandelier; npx: chandelier-mcp@latest in the client config; Claude Desktop: the new .mcpb from github.com/acidka/chandelier/releases; then restart the client';

export const updateFile = (home = homedir()): string => join(home, '.chandelier', 'update.json');
export const updateOff = (env: Record<string, string | undefined> = process.env): boolean => /^(0|off|false|no)$/i.test(env.CHANDELIER_UPDATE_CHECK ?? '');

interface Cache { checked: number; latest: string }

/** a newer than b (x.y.z; a pre-release suffix counts as older than its release) */
export function newer(a: string, b: string): boolean {
  const p = (v: string) => { const [core, pre] = v.split('-'); return { n: core.split('.').map((x) => Number(x) || 0), pre: pre !== undefined }; };
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x.n[i] ?? 0) !== (y.n[i] ?? 0)) return (x.n[i] ?? 0) > (y.n[i] ?? 0);
  return !x.pre && y.pre;
}

export function readCache(text: string | null | undefined): Cache | null {
  try {
    const c = JSON.parse(text ?? '') as Cache;
    return typeof c.checked === 'number' && typeof c.latest === 'string' ? c : null;
  } catch { return null; }
}

/** What `status` and `doctor` show: set only when npm has a newer version than this one. */
export function notice(cache: Cache | null, current = VERSION): { latest: string; current: string; how: string } | undefined {
  return cache && newer(cache.latest, current) ? { latest: cache.latest, current, how: HOW } : undefined;
}

/** The cached answer; asks npm when it is older than a day (or missing). Never throws; null when off or unknown. */
export async function refreshUpdate(o: { file?: string; now?: number; fetchFn?: typeof fetch; timeoutMs?: number; env?: Record<string, string | undefined> } = {}): Promise<Cache | null> {
  if (updateOff(o.env)) return null;
  const file = o.file ?? updateFile(), now = o.now ?? Date.now();
  let cache: Cache | null = null;
  try { cache = readCache(readFileSync(file, 'utf8')); } catch { /* no file yet */ }
  if (cache && now - cache.checked < DAY && cache.checked <= now) return cache;
  try {
    const r = await (o.fetchFn ?? fetch)(REGISTRY, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(o.timeoutMs ?? 3000) });
    if (!r.ok) return cache;
    const v = ((await r.json()) as { version?: unknown }).version;
    if (typeof v !== 'string' || !/^\d+\.\d+\.\d+/.test(v)) return cache;
    cache = { checked: now, latest: v };
    try { mkdirSync(dirname(file), { recursive: true, mode: 0o700 }); writeFileSync(file, JSON.stringify(cache), { mode: 0o600 }); } catch { /* read-only home: ask again next time */ }
    return cache;
  } catch { return cache; } // offline, blocked or slow: say nothing
}

let pending: Promise<unknown> | null = null;
/** Ask in the background at most once per server process run at a time (status calls this; it never waits). */
export function refreshInBackground(): void {
  if (pending || updateOff()) return;
  pending = refreshUpdate().finally(() => { pending = null; });
}

/** The cached notice, without asking npm (sync: status replies at once). */
export function cachedNotice(file = updateFile(), env: Record<string, string | undefined> = process.env): ReturnType<typeof notice> {
  if (updateOff(env)) return undefined;
  try { return notice(readCache(readFileSync(file, 'utf8'))); } catch { return undefined; }
}
