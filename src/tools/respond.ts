// Turning runtime envelopes into MCP results, with a response budget.
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { Envelope } from '../runtime.js';
import { J, type ToolDef, type Ctx } from './types.js';
import { project } from './brief.js';

export const BUDGET = 20_000;

const HINT = 'reply over the size budget: ask for less (refs, limit, fields)';
type Cut = { path: string; shown?: number; total?: number; chars?: number };

/** The part to shorten: follow the child holding more than half of its parent's size; an array without such an
 *  element (or a string) is the one to cut. Objects can't be cut, so we go into their largest value. */
function target(node: unknown, path: string): { node: unknown; path: string; size: number; parent?: any; key?: string | number } | null {
  let cur: any = node, p = path, parent: any, key: string | number | undefined;
  for (;;) {
    const size = J(cur).length;
    if (typeof cur === 'string') return { node: cur, path: p, size, parent, key };
    if (!cur || typeof cur !== 'object') return null;
    const entries: [string | number, unknown][] = Array.isArray(cur) ? cur.map((v, i) => [i, v]) : Object.entries(cur).filter(([k]) => !(p === '' && k === 'truncated'));
    if (!entries.length) return null;
    let best: [string | number, unknown] = entries[0], bestSize = -1;
    for (const e of entries) { const n = J(e[1]).length; if (n > bestSize) { best = e; bestSize = n; } }
    if (Array.isArray(cur) && bestSize <= size / 2) return { node: cur, path: p, size, parent, key };
    parent = cur; key = best[0];
    p = typeof key === 'number' ? `${p}[${key}]` : (p ? `${p}.${key}` : key);
    cur = best[1];
  }
}

/** JSON of v within budget characters, always parseable: the largest list is shortened (its first items kept) and a
 *  long string cut, until it fits; root.truncated = {cuts: [{path, shown, total} | {path, chars}], hint} says what. */
export function fitJson(v: unknown, budget = BUDGET): string {
  const s = J(v);
  if (s === undefined || s.length <= budget) return s;
  let root: any = JSON.parse(s);
  if (!root || typeof root !== 'object' || Array.isArray(root)) root = { result: root };
  const cuts: Cut[] = [];
  root.truncated = { cuts, hint: HINT };
  for (let i = 0; i < 40; i++) {
    const cur = J(root);
    if (cur.length <= budget) return cur;
    const t = target(root, '');
    if (!t || t.size < 20) break;
    const over = cur.length - budget + 120; // room for the cut's own note
    const cut = cuts.find((c) => c.path === t.path);
    if (typeof t.node === 'string') {
      const keep = Math.max(0, t.node.length - over);
      t.parent[t.key!] = t.node.slice(0, keep) + '…';
      if (cut) continue;
      cuts.push({ path: t.path, chars: t.node.length });
    } else {
      const arr = t.node as unknown[], want = t.size - over;
      let k = 0, acc = 2;
      while (k < arr.length && acc + J(arr[k]).length + 1 <= want) { acc += J(arr[k]).length + 1; k++; }
      if (k >= arr.length) k = arr.length - 1;
      if (cut) cut.shown = k; else cuts.push({ path: t.path, shown: k, total: arr.length });
      arr.length = k;
    }
  }
  return J({ truncated: { chars: s.length, hint: HINT } });
}

/** fitJson for a reply that is already serialized. */
export function clip(s: string, budget = BUDGET): string {
  if (s.length <= budget) return s;
  try { return fitJson(JSON.parse(s), budget); } catch { return J({ truncated: { chars: s.length, hint: HINT } }); }
}

export function errorText(env: Envelope): string {
  const o: Record<string, unknown> = { error: env.error };
  if (env.code) o.code = env.code;
  if (env.line) o.line = env.line;
  if (env.where) o.where = env.where;
  if (env.doc !== undefined) o.doc = env.doc;
  if (env.warnings?.length) o.warnings = env.warnings;
  return J(o);
}

export function respond(env: Envelope): CallToolResult {
  if (!env.ok) return { content: [{ type: 'text', text: errorText(env) }], isError: true };
  const content: CallToolResult['content'] = [{ type: 'text', text: fitJson(env.data ?? null) }];
  if (env.warnings?.length) content.push({ type: 'text', text: 'warnings: ' + J(env.warnings) });
  return { content };
}

/** A tool's runtime step, run alone (what a tool without run() does). */
export async function runStep(tool: ToolDef, args: any, ctx: Ctx): Promise<Envelope> {
  const s = await tool.step!(args, ctx);
  if (s.activate) await ctx.T.call('activate');
  const env = await ctx.rt.cmd(s.cmd, s.args, { settings: s.settings as any });
  if (env.ok) { tool.after?.(env.data, args, ctx); env.data = project(tool.name, env.data, args, ctx.settings); }
  return env;
}
