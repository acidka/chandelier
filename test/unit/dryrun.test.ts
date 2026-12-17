// F2 (pre-1.0): batch {dry_run} without files — the names each step uses, what earlier steps create, the report.
import { describe, it, expect } from 'vitest';
import { namesOf, dryRun } from '../../src/tools/dryrun.js';

const fakeCtx = (doc: { artboards?: number; refs?: Record<string, number | string>; missing?: Record<string, string[]>; fonts?: Record<string, { name?: string; error?: string }> }) => {
  const asked: any[] = [];
  return {
    asked,
    ctx: { rt: { cmd: async (cmd: string, args: any) => { asked.push({ cmd, args }); return { ok: true, data: { doc: 'Job.ai', artboards: doc.artboards ?? 1, refs: doc.refs ?? {}, missing: { swatches: [], gradients: [], pstyles: [], cstyles: [], ...doc.missing }, fonts: doc.fonts ?? {} } }; } } } as any,
  };
};
const json = (r: any) => JSON.parse(r.content[0].text);

describe('batch dry_run without files', () => {
  it('collects refs, colour names, styles and fonts from any depth', () => {
    const w = namesOf({ refs: ['name:A', '123'], items: [{ fill: 'swatch:Navy@50', stroke: 'gradient:Sky@45', paragraph_style: 'Body' }], character_style: 'Em', font: 'Inter Bold', text: 'swatch: in text? no' });
    expect([...w.refs]).toEqual(['name:A', '123']);
    expect([...w.swatches]).toEqual(['Navy']);
    expect([...w.gradients]).toEqual(['Sky']);
    expect([...w.pstyles]).toEqual(['Body']);
    expect([...w.cstyles]).toEqual(['Em']);
    expect([...w.fonts]).toEqual(['Inter Bold']);
  });

  it('names created by earlier steps count; @n must point back; a document switch stops the check', async () => {
    const { ctx, asked } = fakeCtx({});
    const r = json(await dryRun([
      { tool: 'swatches', args: { action: 'add', name: 'Navy', color: '#123456' } },
      { tool: 'styles', args: { action: 'create', name: 'Body' } },
      { tool: 'create_shape', args: { shape: 'rect', fill: 'swatch:Navy', name: 'Logo box' } },
      { tool: 'modify_items', args: { refs: ['@2', 'name:Logo*', '@9'], paragraph_style: 'Body' } },
      { tool: 'documents', args: { action: 'open', path: 'x.ai' } },
      { tool: 'modify_items', args: { refs: 'name:Later' } },
    ], ctx));
    expect(asked[0].args).toMatchObject({ refs: [], swatches: [], pstyles: [] }); // nothing left to ask Illustrator
    expect(r).toMatchObject({ ok: false, checked: 5, steps: 6, changed: 'nothing', problems: [{ step: 3, what: 'ref "@9": only earlier steps (0…2)' }] });
    expect(r.notes[0]).toMatch(/^step 5 not checked: step 4 \(documents open\)/);
  });

  it('reports what the document lacks; after a script step only as warnings', async () => {
    const { ctx } = fakeCtx({ artboards: 2, refs: { 'name:Ghost': 'No item named "Ghost".', selection: 0 }, missing: { swatches: ['Gold'], cstyles: ['Em'] }, fonts: { Helvetica: { name: 'Helvetica' }, 'Inter Semi': { name: 'Inter-SemiBold' }, Nope: { error: 'Font not found: "Nope". Installed families: Arial.' } } });
    const r = json(await dryRun([
      { tool: 'modify_items', args: { refs: 'name:Ghost', fill: 'swatch:Gold' }, artboard: 3 },
      { tool: 'create_text', args: { text: 'a', font: 'Inter Semi', character_style: 'Em' } },
      { tool: 'run_script', args: { code: 'return 1;' } },
      { tool: 'modify_items', args: { refs: 'selection', fill: 'swatch:Gold' } },
      { tool: 'create_text', args: { text: 'b', font: 'Nope' } },
    ], ctx, { name: 'Other.ai' }));
    expect(r.ok).toBe(false);
    expect(r.problems.map((p: any) => [p.step, p.what, !!p.warning])).toEqual([
      [-1, 'expect_doc: the active document is "Job.ai", not "Other.ai"', false],
      [0, 'ref "name:Ghost": No item named "Ghost".', false],
      [0, 'no swatch "Gold"', false],
      [0, 'artboard 3 does not exist (the document has 2)', false],
      [1, 'no character style "Em"', false],
      [3, 'ref "selection": nothing is selected (step 2, a script, may create it)', true],
      [3, 'no swatch "Gold" (step 2, a script, may create it)', true],
      [4, 'Font not found: "Nope". Installed families: Arial.', false],
    ]);
    expect(r.fonts).toEqual({ 'Inter Semi': 'Inter-SemiBold' });
    expect(r.notes.join(' ')).toMatch(/run_script steps: only their ES3 check/);
  });
});
