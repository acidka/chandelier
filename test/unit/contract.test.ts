// D3 (pre-1.0): this build keeps the API contract in docs/api/contract.json — no tool, parameter or error code
// removed, renamed or retyped, the panel protocol unchanged. Additions are free; a break needs the snapshot
// rewritten on purpose (node scripts/contract.mjs --write) and "⚠ Breaking" in the release row.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { currentContract, breaks, sig, type Contract } from '../../src/contract/contract.js';
import { PROTOCOL } from '../../src/cep/panel-core.js';

const saved = JSON.parse(readFileSync(new URL('../../docs/api/contract.json', import.meta.url), 'utf8')) as Contract;

describe('API contract (D3)', () => {
  it('this build breaks nothing in docs/api/contract.json', () => {
    expect(breaks(saved, currentContract())).toEqual([]);
  });
  it('the snapshot lists every tool and error code (rewrite it after adding: node scripts/contract.mjs --write)', () => {
    const now = currentContract();
    expect(Object.keys(saved.tools).sort()).toEqual(Object.keys(now.tools).sort());
    expect(saved.error_codes).toEqual(now.error_codes);
    expect(saved.protocol).toBe(PROTOCOL);
  });
  it('finds removals, renames and type changes, not additions', () => {
    const then: Contract = { tools: { a: { x: 'number', y: 'enum(p|q)' }, b: {} }, error_codes: ['E_A', 'E_B'], protocol: 1 };
    const now: Contract = { tools: { a: { x: 'string', z: 'number', y: 'enum(p|q|r)' }, c: {} }, error_codes: ['E_A', 'E_C'], protocol: 2 };
    expect(breaks(then, now)).toEqual(['a.x: number → string', 'tool b removed', 'error code E_B removed', 'panel protocol 1 → 2']); // a.y only grew
    expect(breaks({ ...then, tools: { a: { y: 'enum(p|q)' } } }, { ...then, tools: { a: { y: 'enum(p)' } } })).toEqual(['a.y: enum(p|q) → enum(p)']);
    expect(sig({ type: 'array', items: { type: 'string' } })).toBe('array<string>');
    expect(sig({ anyOf: [{ type: 'string' }, { type: 'number' }] })).toBe('number | string');
  });
});
