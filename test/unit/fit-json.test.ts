// Issue #5 A2: a reply over the budget stays valid JSON (was cut mid-string with a "[truncated …]" marker).
import { describe, it, expect } from 'vitest';
import { fitJson, clip } from '../../src/tools/respond.js';

const item = (i: number) => ({ uuid: String(1000 + i), type: 'path', name: 'die line ' + i, box: [i, i * 2, 55.12, 55.12], geo: [i, i, 54.12, 54.12], fill: 'none', stroke: '#fff4b3' });

describe('fitJson', () => {
  it('returns small replies unchanged', () => {
    expect(fitJson({ a: 1 })).toBe('{"a":1}');
  });
  it('shortens the largest list, keeps its first items, says so', () => {
    const v = { count: 110, items: Array.from({ length: 110 }, (_, i) => item(i)) };
    const s = fitJson(v, 5000);
    expect(s.length).toBeLessThanOrEqual(5000);
    const d = JSON.parse(s);
    expect(d.count).toBe(110);
    expect(d.items[0]).toEqual(item(0));
    expect(d.truncated.cuts[0]).toEqual({ path: 'items', shown: d.items.length, total: 110 });
    expect(d.items.length).toBeGreaterThan(20);
  });
  it('goes into the part that holds the size (batch results → step data → items)', () => {
    const v = { total: 2, completed: 2, results: [{ ok: true, data: { items: Array.from({ length: 2000 }, (_, i) => item(i)) } }, { ok: true, data: { n: 1 } }] };
    const d = JSON.parse(fitJson(v));
    expect(d.results).toHaveLength(2);
    expect(d.truncated.cuts[0].path).toBe('results[0].data.items');
  });
  it('cuts a long string', () => {
    const d = JSON.parse(fitJson({ result: 'x'.repeat(50_000), ms: 3 }, 2000));
    expect(d.ms).toBe(3);
    expect(d.truncated.cuts[0]).toEqual({ path: 'result', chars: 50_000 });
  });
  it('wraps a top-level array or string', () => {
    const d = JSON.parse(fitJson(Array.from({ length: 3000 }, (_, i) => item(i)), 3000));
    expect(Array.isArray(d.result)).toBe(true);
    expect(JSON.parse(fitJson('y'.repeat(9000), 1000)).result.length).toBeLessThan(1000);
  });
  it('always parses and fits, whatever the shape', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const gen = (d: number): unknown => {
      const r = rnd();
      if (d > 3 || r < 0.2) return r < 0.1 ? 'z'.repeat(Math.floor(rnd() * 4000)) : Math.round(rnd() * 1e6);
      if (r < 0.6) return Array.from({ length: Math.floor(rnd() * 25) }, () => gen(d + 1));
      return Object.fromEntries(Array.from({ length: Math.floor(rnd() * 8) }, (_, i) => ['k' + i, gen(d + 1)]));
    };
    let lastResort = 0;
    for (let n = 0; n < 200; n++) {
      const v = gen(0), budget = 500 + Math.floor(rnd() * 5000);
      const s = fitJson(v, budget);
      expect(s.length).toBeLessThanOrEqual(budget);
      if (JSON.stringify(v).length > budget) expect(JSON.parse(s).truncated).toBeDefined();
      expect(() => JSON.parse(s)).not.toThrow();
      if (JSON.parse(s).truncated?.chars) lastResort++;
    }
    expect(lastResort).toBeLessThan(10);
  });
  it('clip works on serialized text', () => {
    expect(() => JSON.parse(clip(JSON.stringify({ items: Array.from({ length: 500 }, (_, i) => item(i)) }), 3000))).not.toThrow();
  });
});
