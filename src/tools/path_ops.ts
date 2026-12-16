import { z } from 'zod';
import type { ToolDef } from './types.js';
import { refSchema } from './common.js';

export const path_ops: ToolDef = {
  name: 'path_ops',
  description: `Path operations (results replace the inputs and become the selection). op:
Pathfinder on 2+ items: unite | minus_front | minus_back | intersect | exclude | divide | trim | merge | crop.
contour (unite, offset by distance, no fill; stroke, stroke_width, default 1 pt black) · outline_stroke · offset (distance, joins) · expand · outline_text · trace (images, preset) · trap (Illustrator Trap → "Traps" layer; distance, tint) · trap_stroke · black (100 K overprint, keep-away in rich black).
name: names the result. Returns {count, items}.`,
  details: `Path operations (results replace the inputs and become the selection). op:
Pathfinder on 2+ items (or one group): "unite" | "minus_front" | "minus_back" | "intersect" | "exclude" | "divide" | "trim" | "merge" | "crop" (a result with several pieces comes back as a group).
"contour" (one outline around the inputs: unite 2+ items or a group, offset by distance if given (joins, default round), fill none, stroke (default black) of stroke_width pt (default 1)) · "outline_stroke" (strokes → filled paths) · "offset" (distance in session units, negative = inwards; joins miter|round|bevel; miter_limit; keep_original) ·
"expand" (bake appearance/effects) · "outline_text" (text → paths; the name is kept, the uuid changes) · "trace" (images → vector paths; preset e.g. "[Black and White Logo]") · "trap" (Illustrator Trap over refs' art: overprinting bands where inks meet, spread/choke chosen for you, on layer "Traps"; distance = width, default 0.25 pt; tint 0–1, default 0.4) · "trap_stroke" (overprinting stroke of each item's fill) · "black" (100 K text ≤ 24 pt, strokes → overprint; items inside rich black get a 100 K keep-away ring, distance wide).
name: names the result when there is one. Returns {count, items}.`,
  shape: {
    op: z.enum(['unite', 'minus_front', 'minus_back', 'intersect', 'exclude', 'divide', 'trim', 'merge', 'crop', 'contour', 'outline_stroke', 'offset', 'expand', 'outline_text', 'trace', 'trap', 'trap_stroke', 'black']),
    preset: z.string().optional(),
    refs: refSchema,
    distance: z.number().optional(),
    tint: z.number().min(0).max(1).optional(),
    joins: z.enum(['miter', 'round', 'bevel']).optional(),
    miter_limit: z.number().min(1).optional(),
    keep_original: z.boolean().optional(),
    stroke: z.string().optional(), stroke_width: z.number().positive().optional(),
    name: z.string().optional(),
  },
  step: (a) => ({ cmd: 'path_ops', args: a }),
};
