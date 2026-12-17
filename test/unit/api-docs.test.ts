// The API reference (docs/api) stays true to the code: every parameter has a meaning, every tool has examples whose
// arguments still pass its schema, and the generated pages match (regenerate: npm run build && node scripts/api-docs.mjs).
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { z } from 'zod';
import { TOOLS } from '../../src/tools/index.js';
import { events } from '../../src/tools/events.js';
import { annotationsOf } from '../../src/tools/annotations.js';
// @ts-expect-error: plain ESM script without types
import { render, load, missingMeanings } from '../../scripts/api-docs.mjs';

const tools = [...TOOLS, events];
const toJSONSchema = (t: (typeof tools)[number]) => z.toJSONSchema(z.object(t.shape), { unrepresentable: 'any' });
const data = load();

describe('API reference (docs/api)', () => {
  it('has a meaning for every parameter (docs/api/params.json)', () => {
    expect(missingMeanings(tools, data.params, toJSONSchema)).toEqual([]);
  });
  it('has no meanings for parameters that no longer exist', () => {
    const stale: string[] = [];
    for (const [tool, params] of Object.entries(data.params as Record<string, Record<string, string>>)) {
      if (tool.startsWith('_')) continue;
      const t = tools.find((x) => x.name === tool);
      if (!t) { stale.push(tool); continue; }
      for (const k of Object.keys(params)) if (!(k in t.shape)) stale.push(`${tool}.${k}`);
    }
    expect(stale).toEqual([]);
  });
  it('has examples for every tool (scripts/api-examples.mjs)', () => {
    const covered = new Set(data.examples.map((e: { tool: string }) => e.tool));
    expect(tools.map((t) => t.name).filter((n) => !covered.has(n))).toEqual([]);
  });
  it('examples still pass the current schemas (except the error examples)', () => {
    const bad: string[] = [];
    for (const e of data.examples as { tool: string; title: string; arguments: unknown }[]) {
      if (e.title.startsWith('Error')) continue;
      const t = tools.find((x) => x.name === e.tool)!;
      const r = z.object(t.shape).strict().safeParse(e.arguments);
      if (!r.success) bad.push(`${e.tool} "${e.title}": ${r.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ')}`);
    }
    expect(bad).toEqual([]);
  });
  it('pages match the code (run node scripts/api-docs.mjs after npm run build)', () => {
    const stale: string[] = [];
    for (const [path, content] of render({ tools, toJSONSchema, ...data, annotationsOf }) as Map<string, string>) {
      if (!existsSync(path) || readFileSync(path, 'utf8') !== content) stale.push(path.replace(/.*docs\//, 'docs/'));
    }
    expect(stale).toEqual([]);
  });
});
