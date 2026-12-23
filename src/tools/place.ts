import { z } from 'zod';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import type { ToolDef } from './types.js';
import { ArgError } from './types.js';
import { refSchema, placeShape } from './common.js';
import { longPathProblem } from '../platform.js';
import { isMenuCommand, menuCommandHint } from '../menu-commands.js';
import { resampleFile, PT, type Units } from '../resample.js';

let n = 0;
export const place: ToolDef = {
  name: 'place',
  description: `Bring a file or SVG markup into the active document.
path: .png/.jpg/.tif/.psd/… (linked; embed:true embeds) · .pdf/.ai/.eps (linked; page for PDFs; editable:true imports the artwork as editable paths) · .svg (editable by default).
svg: SVG markup string instead of a file → editable artwork.
Position: x, y (top-left; default: centred on the artboard), w and/or h (fit "contain" default, keep_ratio default true; "cover" fills w × h and clips). layer / parent, name.
max_ppi (RGB PNG/JPEG): resample down to this ppi at the placed size first (embedded; colour profile kept).
Returns {uuid, name, type, box, how: "linked" | "embedded" | "editable", ppi: [x, y] of a raster (warns < 300 in CMYK), clipped?, resampled?}.`,
  shape: {
    path: z.string().optional(), svg: z.string().optional(),
    embed: z.boolean().optional(), editable: z.boolean().optional(),
    page: z.number().min(1).optional(),
    x: z.number().optional(), y: z.number().optional(), w: z.number().positive().optional(), h: z.number().positive().optional(),
    keep_ratio: z.boolean().optional(), fit: z.enum(['contain', 'cover']).optional(),
    max_ppi: z.number().min(72).max(2400).optional(),
    name: z.string().optional(),
    ...placeShape,
  },
  step(a, { tmp, settings }) {
    const args: Record<string, unknown> = { ...a };
    if (a.svg !== undefined) {
      if (!/<svg[\s>]/i.test(a.svg)) throw new ArgError('svg must be SVG markup (<svg …>…</svg>).');
      const p = join(tmp, `place${++n}.svg`);
      writeFileSync(p, a.svg);
      args.path = p; args.editable = true; delete args.svg;
    } else if (a.path) {
      args.path = resolve(a.path);
      if (!existsSync(args.path as string)) throw new ArgError('File not found: ' + args.path);
      const long = longPathProblem(args.path as string);
      if (long) throw new ArgError(long);
      if (a.max_ppi !== undefined && !a.editable) {
        const units = settings.units as Units, r = resampleFile(args.path as string, tmp, a.max_ppi, a, units);
        delete args.max_ppi;
        if (typeof r === 'string') args.resample_note = r;
        else {
          args.path = r.path; args.embed = true; // the temp file goes away with the server: embed it
          // without w/h the new file would place at its own (smaller) size: keep the size the original had
          if (a.w === undefined && a.h === undefined) { args.w = r.size_pt[0] / PT[units]; args.h = r.size_pt[1] / PT[units]; args.keep_ratio = false; }
          args.resampled = { from: r.from, to: r.to, ppi_before: r.ppi_before, ppi: r.ppi, ...(r.note ? { note: r.note } : {}) };
        }
      }
    } else throw new ArgError('Give path or svg.');
    return { cmd: 'place', args };
  },
};

export const menu_command: ToolDef = {
  name: 'menu_command',
  description: 'Escape hatch: run an Illustrator menu command by its internal name (app.executeMenuCommand), e.g. "group", "expandStyle", "Live Pathfinder Add", "OffsetPath v22" (outline stroke), "selectall", "deselectall". refs are selected first. Returns the selection afterwards. WARNING: commands that open a dialog block Illustrator until someone closes it — prefer the dedicated tools.',
  shape: { command: z.string().min(1), refs: refSchema.optional() },
  step: (a) => ({ cmd: 'menu_command', args: isMenuCommand(a.command) ? a : { ...a, unknown: menuCommandHint(a.command) } }),
};

export const history: ToolDef = {
  name: 'history',
  description: 'Undo or redo in the active document. One step = one earlier tool call (a whole batch is one step); a call cannot undo itself. action "undo" (default) | "redo", count (default 1).',
  shape: { action: z.enum(['undo', 'redo']).optional(), count: z.number().min(1).max(100).optional() },
  step: (a) => ({ cmd: 'history', args: a }),
};
