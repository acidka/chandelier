// Blind-retry breaker (issue #5 C15): agents, smaller models most, repeat a failing call until Illustrator
// destabilises. The same call (tool + arguments) failing 3 times in a row, or 5 times in 10 minutes, is refused
// until something changes: other arguments, a success (ends a streak), or 10 minutes. CHANDELIER_RETRY_LIMIT=0 turns it off (pipelines that
// retry by their own rules); a number sets the in-a-row limit (the window limit stays 5, or the row limit if higher).
import { createHash } from 'node:crypto';

const IGNORED = new Set(['key', 'timeout', 'retries']);
const FREE = new Set(['status', 'configure', 'tools', 'events']);

/** stable JSON (sorted keys) of the arguments that decide what a call does */
function stable(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable((v as any)[k])).join(',') + '}';
  return JSON.stringify(v) ?? 'null';
}

export class Breaker {
  private calls = new Map<string, { streak: number; fails: number[]; error: string }>();
  constructor(readonly row = 3, readonly window = 5, readonly windowMs = 10 * 60_000) {}

  static fromEnv(env = process.env.CHANDELIER_RETRY_LIMIT): Breaker | null {
    if (env === undefined || env === '') return new Breaker();
    const n = Number(env);
    if (!Number.isFinite(n) || n <= 0) return null;
    return new Breaker(n, Math.max(5, n));
  }

  key(tool: string, args: unknown): string | null {
    if (FREE.has(tool)) return null;
    const rest = args && typeof args === 'object' ? Object.fromEntries(Object.entries(args).filter(([k]) => !IGNORED.has(k))) : args;
    return tool + ':' + createHash('sha1').update(stable(rest)).digest('hex').slice(0, 16);
  }

  /** the refusal text when this call has failed too often, else null */
  check(tool: string, k: string | null, now = Date.now()): string | null {
    const s = k ? this.calls.get(k) : undefined;
    if (!s) return null;
    s.fails = s.fails.filter((t) => now - t < this.windowMs);
    const why = s.streak >= this.row ? `${s.streak} times in a row` : (s.fails.length >= this.window ? `${s.fails.length} times in ${Math.round(this.windowMs / 60_000)} minutes` : null);
    if (!why) return null;
    return `not run: this exact ${tool} call failed ${why} (last error: ${s.error.slice(0, 200)}). Repeating it won't help: change the arguments, fix the cause, or status {restart} if Illustrator is unstable. CHANDELIER_RETRY_LIMIT=0 turns this check off.`;
  }

  record(k: string | null, ok: boolean, error = '', now = Date.now()): void {
    if (!k) return;
    // a success ends the streak; the failures stay in the window, so a pass/fail loop is still caught
    if (ok) { const s = this.calls.get(k); if (s) s.streak = 0; return; }
    const s = this.calls.get(k) ?? { streak: 0, fails: [], error: '' };
    s.streak++; s.fails.push(now); s.error = error;
    this.calls.set(k, s);
    if (this.calls.size > 500) this.calls.delete(this.calls.keys().next().value!);
  }
}
