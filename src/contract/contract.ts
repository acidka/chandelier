// D3 (pre-1.0): the API contract as data — every tool's parameters with a type signature, the error codes, the
// panel protocol — compared by unit test `contract` with docs/api/contract.json. Adding is free; removing, renaming
// or changing a type fails the test until the file is rewritten on purpose (node scripts/contract.mjs --write) and the
// release row says "⚠ Breaking" (docs/contract.md).
import { z } from 'zod';
import { TOOLS } from '../tools/index.js';
import { events } from '../tools/events.js';
import { toolsTool } from '../tools/tools_meta.js';
import { ERROR_CODES } from '../errors.js';

/** A short type signature of a JSON schema: "string", "number", "enum(a|b)", "array<string>", "object{a,b}", … */
export function sig(s: any): string {
  if (!s || typeof s !== 'object') return 'any';
  if (s.enum) return `enum(${[...s.enum].sort().join('|')})`;
  if (s.const !== undefined) return `const(${JSON.stringify(s.const)})`;
  const alt = s.anyOf ?? s.oneOf;
  if (alt) return [...new Set(alt.map(sig))].sort().join(' | ');
  if (s.type === 'array') return Array.isArray(s.prefixItems) ? `tuple<${s.prefixItems.map(sig).join(',')}>` : `array<${sig(s.items)}>`;
  if (s.type === 'object') return s.properties ? `object{${Object.keys(s.properties).sort().join(',')}}` : 'object';
  if (s.type === 'integer') return 'number';
  return typeof s.type === 'string' ? s.type : 'any';
}

export interface Contract { tools: Record<string, Record<string, string>>; error_codes: string[]; protocol: number }

export function currentContract(): Contract {
  const tools: Contract['tools'] = {};
  for (const t of [...TOOLS, events, toolsTool([])].sort((a, b) => a.name.localeCompare(b.name))) {
    const js = z.toJSONSchema(z.object(t.shape), { unrepresentable: 'any' }) as { properties?: Record<string, unknown> };
    tools[t.name] = Object.fromEntries(Object.entries(js.properties ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sig(v)]));
  }
  return { tools, error_codes: Object.keys(ERROR_CODES).sort(), protocol: 1 };
}

/** An enum that only gained values is an addition. */
function grows(then: string, now: string): boolean {
  const e = (x: string) => /^enum\((.*)\)$/.exec(x)?.[1].split('|');
  const a = e(then), b = e(now);
  return !!a && !!b && a.every((v) => b.includes(v));
}

/** What `now` broke of `then` (additions are not listed). */
export function breaks(then: Contract, now: Contract): string[] {
  const out: string[] = [];
  for (const [tool, params] of Object.entries(then.tools)) {
    const cur = now.tools[tool];
    if (!cur) { out.push(`tool ${tool} removed`); continue; }
    for (const [p, t] of Object.entries(params)) {
      if (!(p in cur)) out.push(`${tool}.${p} removed`);
      else if (cur[p] !== t && !grows(t, cur[p])) out.push(`${tool}.${p}: ${t} → ${cur[p]}`);
    }
  }
  for (const c of then.error_codes) if (!now.error_codes.includes(c)) out.push(`error code ${c} removed`);
  if (then.protocol !== now.protocol) out.push(`panel protocol ${then.protocol} → ${now.protocol}`);
  return out;
}
