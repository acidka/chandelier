import { z } from 'zod';
import { resolve } from 'node:path';
import type { ToolDef } from './types.js';
import { ArgError, text, fail, J } from './types.js';
import { respond, runStep } from './respond.js';
import { installFont, type Installed } from '../fontinstall.js';
import { refSchema } from './common.js';
import { readAse } from '../ase.js';

const stop = z.object({ color: z.string(), at: z.number().min(0).max(100).optional(), opacity: z.number().min(0).max(100).optional(), midpoint: z.number().min(13).max(87).optional() });

export const swatches: ToolDef = {
  name: 'swatches',
  description: `Swatches of the active document. kind: global (default for add) | spot | process | gradient.
action: list · add (name, color; updates an existing one; gradient: type, stops) · update (name → color / stops / new_name) · remove · clean_defaults · import (.ase path) · recolor (refs → nearest of "to" swatches within tolerance, or map; dry_run) · convert (mode cmyk|rgb|gray).
Use as colours: "swatch:Name", "swatch:Name@50" (tint), "gradient:Name@45".`,
  details: `Swatches of the active document. kind: "global" (default for add: edit once, every use updates) | "spot" | "process" | "gradient".
action: "list" (kind, group) · "add" (name, color — updates an existing one, so batches re-run; gradient: type linear|radial, stops [{color, at 0-100, opacity, midpoint}]; group) · "update" (name → color / stops / new_name / group) · "remove" (name or names) ·
"clean_defaults" (drop default process swatches, unused default gradients/patterns, empty groups; keeps None, Registration, global, spot and "keep") ·
"import" (path: .ase; kind, group override) · "recolor" (refs? default all: fills, strokes, text runs, gradient stops → nearest of to [swatch names, "group:Name"; default global/spot] within tolerance ΔE (20), or map {"cmyk(…)": "swatch:X"}; tints kept; dry_run) → {colors [{from, to, de, uses}], unmatched} · "convert" (mode cmyk|rgb|gray via colour profiles; refs default all; cmyk/rgb also switch the document mode).
Use as colours: "swatch:Name", "swatch:Name@50" (tint), "gradient:Name@45" (angle).`,
  shape: {
    action: z.enum(['list', 'add', 'update', 'remove', 'clean_defaults', 'import', 'recolor', 'convert']).optional(),
    name: z.string().optional(), names: z.array(z.string()).optional(), new_name: z.string().optional(),
    kind: z.enum(['global', 'spot', 'process', 'gradient', 'pattern', 'none', 'registration']).optional(),
    color: z.string().optional(),
    type: z.enum(['linear', 'radial']).optional(),
    stops: z.array(stop).optional(),
    group: z.string().optional(),
    keep: z.array(z.string()).optional(),
    limit: z.number().min(1).optional(),
    path: z.string().optional(),
    refs: refSchema.optional(), to: z.array(z.string()).optional(), map: z.record(z.string(), z.string()).optional(),
    tolerance: z.number().min(0).optional(), dry_run: z.boolean().optional(), mode: z.enum(['cmyk', 'rgb', 'gray']).optional(),
  },
  step(a) {
    if (a.action !== 'import') return { cmd: 'swatches', args: a };
    if (!a.path) throw new ArgError('import needs path (an .ase file)');
    let items;
    try { items = readAse(resolve(a.path)); } catch (e) { throw new ArgError(`import: ${(e as Error).message}`); }
    if (!items.length) throw new ArgError('import: no colours in ' + a.path);
    const { path: _p, ...rest } = a;
    return { cmd: 'swatches', args: { ...rest, items } };
  },
};

export const fonts: ToolDef = {
  name: 'fonts',
  description: 'Installed fonts. query (substring of PostScript or "Family Style" name) and/or family (exact) → [{name (PostScript), family, style}] (limit default 50); families_only:true lists family names. resolve:"Montserrat SemiBold" shows which font fuzzy matching picks. install: a font file (or list) the user named → copied into the user\'s font folder; says whether Illustrator sees it.',
  shape: {
    query: z.string().optional(), family: z.string().optional(),
    families_only: z.boolean().optional(), resolve: z.string().optional(),
    limit: z.number().min(1).max(2000).optional(),
    install: z.union([z.string(), z.array(z.string())]).optional(),
  },
  step: (a) => {
    if (a.install !== undefined) throw new ArgError('fonts {install} is not a batch step: call fonts on its own');
    return { cmd: 'fonts', args: a };
  },
  async run(a, ctx) {
    if (a.install === undefined) return respond(await runStep(fonts, a, ctx));
    const files = Array.isArray(a.install) ? a.install : [a.install];
    const installed: Installed[] = [], failed: { file: string; error: string }[] = [];
    for (const f of files) {
      try { installed.push(installFont(f)); } catch (e) { failed.push({ file: f, error: (e as Error).message }); }
    }
    const ps = installed.flatMap((i) => i.ps);
    let seen: string[] | null = null, unseen: string[] = [];
    if (ps.length) {
      const env = await ctx.rt.cmd<{ seen: string[]; unseen: string[] }>('fonts', { check: ps });
      if (env.ok && env.data) ({ seen, unseen } = env.data);
    }
    const out = {
      installed: installed.map((i) => ({ file: i.file, to: i.to, family: i.family, fonts: i.ps, already: i.already || undefined })),
      failed: failed.length ? failed : undefined,
      illustrator_sees: seen ?? undefined,
      not_seen_yet: unseen.length ? unseen : undefined,
      hint: unseen.length ? 'Illustrator has not picked these up yet: save the documents, then status {restart} (it reopens them), and check with fonts {query}.' : undefined,
    };
    return installed.length ? text(out) : fail(J({ error: 'no font installed', code: 'E_ARGS', ran: 'no', ...out }));
  },
};
