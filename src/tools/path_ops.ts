import { z } from 'zod';
import type { ToolDef } from './types.js';
import { refSchema } from './common.js';

export const path_ops: ToolDef = {
  name: 'path_ops',
  description: `Path operations (results replace the inputs and become the selection). op:
Pathfinder on 2+ items: unite | minus_front | minus_back | intersect | exclude | divide | trim | merge | crop.
contour (unite, offset by distance, no fill; stroke, stroke_width, default 1 pt black) · outline_stroke · offset (distance, joins) · expand · outline_text · simplify (fewer points; precision %) · blend (2+ items, steps) · flatten (transparency → opaque art; include what lies below) · trace (images, preset) · trap (Illustrator Trap → "Traps" layer; distance, tint) · trap_stroke · black (100 K overprint, keep-away in rich black).
name: names the result. Returns {count, items}.`,
  details: `Path operations (results replace the inputs and become the selection). op:
Pathfinder on 2+ items (or one group): "unite" | "minus_front" | "minus_back" | "intersect" | "exclude" | "divide" | "trim" | "merge" | "crop" (a result with several pieces comes back as a group).
"contour" (one outline around the inputs: unite 2+ items or a group, offset by distance if given (joins, default round), fill none, stroke (default black) of stroke_width pt (default 1)) · "outline_stroke" (strokes → filled paths) · "offset" (distance in session units, negative = inwards; joins miter|round|bevel; miter_limit; keep_original) ·
"expand" (bake appearance/effects, blends) · "simplify" (fewer anchor points on paths, same uuid; precision 0–100 %, default 50: higher keeps closer and is slower; the reply's points = [before, after]) · "blend" (a live blend of 2+ items with steps shapes between each pair, default 5; one blend: new steps; op expand turns it into shapes) · "flatten" (Flatten Transparency: opaque art that looks the same, spots and overprint kept; ppi for what must become an image, default 300; put the transparent items and all art below them in refs; result: an unnamed group) · "outline_text" (text → paths; the name is kept, the uuid changes) · "trace" (images → vector paths; preset e.g. "[Black and White Logo]") · "trap" (Illustrator Trap over refs' art: overprinting bands where inks meet, spread/choke chosen for you, on layer "Traps"; distance = width, default 0.25 pt; tint 0–1, default 0.4) · "trap_stroke" (overprinting stroke of each item's fill) · "black" (100 K text ≤ 24 pt, strokes → overprint; items inside rich black get a 100 K keep-away ring, distance wide).
name: names the result when there is one. Returns {count, items}.`,
  shape: {
    op: z.enum(['unite', 'minus_front', 'minus_back', 'intersect', 'exclude', 'divide', 'trim', 'merge', 'crop', 'contour', 'outline_stroke', 'offset', 'expand', 'outline_text', 'simplify', 'blend', 'flatten', 'trace', 'trap', 'trap_stroke', 'black']),
    preset: z.string().optional(),
    refs: refSchema,
    distance: z.number().optional(),
    tint: z.number().min(0).max(1).optional(),
    joins: z.enum(['miter', 'round', 'bevel']).optional(),
    miter_limit: z.number().min(1).optional(),
    keep_original: z.boolean().optional(),
    precision: z.number().min(0).max(100).optional(),
    steps: z.number().int().min(1).max(1000).optional(),
    ppi: z.number().min(72).max(2400).optional(),
    stroke: z.string().optional(), stroke_width: z.number().positive().optional(),
    name: z.string().optional(),
  },
  step: (a) => ({ cmd: 'path_ops', args: a }),
};
