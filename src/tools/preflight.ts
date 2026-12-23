import { z } from 'zod';
import type { ToolDef } from './types.js';
import { text } from './types.js';
import { errorText, clip } from './respond.js';
import { readAiBleed } from '../aifile.js';
import { imageColorMode, embeddedIcc } from '../imagefile.js';
import { iccInfo } from '../icc.js';
import { J } from './types.js';
import { refSchema } from './common.js';
import { installedFonts, glyphTest, NO_GLYPH, type Face } from '../fontfiles.js';

const CATS = ['missing_font', 'missing_glyph', 'broken_link', 'rgb_in_cmyk', 'overset_text', 'white_overprint', 'registration_color', 'low_res', 'empty_text', 'default_text', 'split_text',
  'off_artboard', 'small_text', 'variable_font', 'hairline', 'no_bleed', 'low_contrast', 'off_token', 'trap', 'black_knockout', 'rich_black', 'ink_limit', 'special_plate', 'reversed', 'unsafe', 'tint', 'multi_ink', 'spot_duplicate', 'image_profile', 'barcode', 'spot_color', 'overprint', 'transparency', 'live_text', 'empty_group'] as const;

export const preflight: ToolDef = {
  name: 'preflight',
  description: `Print checks of the active document in one pass (hidden and non-printing items skipped unless include_non_printing).
errors: missing_font, missing_glyph, broken_link, rgb_in_cmyk, overset_text, white_overprint · warnings: low_res, small_text, split_text (lines of one text as separate objects), hairline, no_bleed, off_artboard, ink_limit, rich_black, black_knockout, reversed, unsafe, tint, multi_ink, special_plate, spot_duplicate, image_profile, barcode, variable_font, low_contrast, off_token, trap (trap: true) and more · info: spot_color, overprint, transparency, live_text.
Thresholds: min_dpi, min_text_pt, hairline_pt, limits; ignore: categories; artboard or refs: only those items. Also inks and the bleed.`,
  details: `Print checks of the active document in one pass; hidden items and hidden/non-printing layers are skipped (skipped_non_printing) unless include_non_printing.
errors: missing_font, missing_glyph (no glyph in the font), broken_link, rgb_in_cmyk (paths, text, images), overset_text, white_overprint ·
warnings: registration_color, low_res (< min_dpi 300), empty_text, default_text (unnamed 12 pt Myriad), split_text (the lines of one text as separate objects: edit_text {refs: lines, join: "lines"}), off_artboard, small_text (< min_text_pt 5), variable_font (PDFs misname its instances: swap or outline), hairline (< hairline_pt 0.25), no_bleed (art at the edge, no bleed), low_contrast (WCAG AA; RGB documents or contrast:true), off_token (outside tokens {colors, fonts, sizes}), black_knockout (100 K text/strokes knocking out of colour), rich_black (small), ink_limit (C+M+Y+K > limits.ink, default 300), special_plate (die/white/varnish/foil: spot, 100 %, overprint), reversed (light text < limits.reversed 7 pt, strokes < reversed_line 0.3 on ≥ 100 % ink), unsafe (text/logo* off "Print guides" safe areas, across folds; else < limits.safe 3 mm from trim), tint (an ink < limits.tints[0] 3 %; one ink > tints[1] 95 %), multi_ink (text < 12 pt / strokes < 1 pt in 3+ inks, CMY greys), spot_duplicate (one ink, two spot names), image_profile (linked CMYK image made for another profile), barcode (groups named barcode*/qr*: ink, size), trap (trap: true|width: untrapped edges; runs Trap on a copy) ·
info: spot_color (real spots only), overprint, transparency, live_text, empty_group.
Also inks (plates, spots) and the bleed. ignore: categories; max_items per category (20); artboard or refs: only those items.`,
  shape: {
    ignore: z.array(z.enum(CATS)).optional(),
    artboard: z.number().min(0).optional(),
    refs: refSchema.optional(),
    include_non_printing: z.boolean().optional(),
    min_dpi: z.number().positive().optional(),
    min_text_pt: z.number().min(0).optional(),
    hairline_pt: z.number().min(0).optional(),
    max_items: z.number().min(0).max(500).optional(),
    contrast: z.boolean().optional(),
    trap: z.union([z.boolean(), z.number().positive()]).optional(),
    limits: z.object({ ink: z.number().min(0).optional(), reversed: z.number().min(0).optional(), reversed_line: z.number().min(0).optional(), safe: z.number().min(0).optional(), tints: z.array(z.number().min(0).max(100)).length(2).optional() }).optional(),
    tokens: z.object({ colors: z.array(z.string()).optional(), fonts: z.array(z.string()).optional(), sizes: z.array(z.number()).optional() }).optional(),
  },
  step: (a) => ({ cmd: 'preflight', args: a }),
  async run(a, { rt }) {
    const env = await rt.cmd<any>('preflight', a);
    if (!env.ok) return { content: [{ type: 'text', text: errorText(env) }], isError: true };
    const d = env.data;
    let bleed = d.bleed, source = bleed ? 'xmp' : 'unknown';
    if (!bleed && d.path && /\.ai$/i.test(d.path)) {
      try { bleed = await readAiBleed(d.path); if (bleed) source = d.saved ? 'file' : 'file (unsaved changes not included)'; } catch { /* unknown */ }
    }
    const hasBleed = bleed && (bleed.left || bleed.top || bleed.right || bleed.bottom);
    if (!hasBleed && d.edge_items > 0 && !(a.ignore ?? []).includes('no_bleed')) {
      d.checks.no_bleed = { severity: 'warning', count: d.edge_items, items: [], note: `${d.edge_items} item(s) reach past an artboard edge but the document bleed is ${bleed ? 0 : 'unknown'}: export with bleed (export {bleed}) or the edge will show white after trimming` };
      d.summary.warnings += d.edge_items;
    }
    // linked raster images: Illustrator can't tell their colour mode, the file header can
    if (!(a.ignore ?? []).includes('rgb_in_cmyk')) {
      for (const l of d.linked as { uuid: string; name?: string; path: string }[]) {
        let mode = 'unknown';
        try { mode = imageColorMode(l.path); } catch { /* unreadable */ }
        if (mode === 'cmyk' && d.profile && !(a.ignore ?? []).includes('image_profile')) imageProfile(l, d);
        if (mode !== 'rgb' && mode !== 'indexed') continue;
        const c = (d.checks.rgb_in_cmyk ??= { severity: 'error', count: 0, items: [] });
        c.count++; d.summary.errors++; d.ok = false;
        if (c.items.length < d.max) c.items.push({ uuid: l.uuid, name: l.name, type: 'placed', detail: `linked ${mode.toUpperCase()} image ${l.path}` });
      }
    }
    if ((a.ignore ?? []).includes('rgb_in_cmyk')) for (const l of d.linked as { uuid: string; name?: string; path: string }[]) {
      try { if (imageColorMode(l.path) === 'cmyk' && d.profile && !(a.ignore ?? []).includes('image_profile')) imageProfile(l, d); } catch { /* unreadable */ }
    }
    glyphCheck(d, a.ignore ?? []);
    d.bleed_pt = bleed ? { ...bleed, source } : { source };
    delete d.path; delete d.saved; delete d.bleed; delete d.profile; delete d.edge_items; delete d.linked; delete d.glyphs; delete d.max;
    return text(clip(J(d)));
  },
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
/** A linked CMYK image whose embedded profile is not the document's: its CMYK numbers were made for another press. */
function imageProfile(l: { uuid: string; name?: string; path: string }, d: any) {
  let name: string | null = null;
  try { const buf = embeddedIcc(l.path); name = buf ? iccInfo(buf)?.name ?? null : null; } catch { /* unreadable */ }
  if (!name || norm(name) === norm(d.profile)) return;
  const c = (d.checks.image_profile ??= { severity: 'warning', count: 0, items: [] });
  c.count++; d.summary.warnings++;
  if (c.items.length < d.max) c.items.push({ uuid: l.uuid, name: l.name, type: 'placed', detail: `CMYK image made for "${name}", the document is "${d.profile}": its numbers print unchanged; convert it to the document's profile (Photoshop: Convert to Profile) or ask the printer` });
}

const hex = (c: number) => 'U+' + c.toString(16).toUpperCase().padStart(4, '0');
type GlyphFrame = { uuid: string; name?: string; fonts: string[]; chars: string; at?: Record<string, string>; partial?: boolean };
type Test = ((c: number) => boolean) | null;

/** missing_glyph (issue #5 B6). Illustrator has no API for glyph coverage, so the fonts' files are read (their cmap).
 *  Per text frame: a character its own font has no glyph for prints as an empty box; one that Illustrator's Missing
 *  Glyph Protection moved to another font (the text's fonts lack it) prints, but in that font. Both are reported.
 *  Characters whose font has no readable file (a missing font, Type 1, .dfont) are not guessed at: counted in a note. */
export function glyphCheck(d: any, ignore: string[], fonts: () => Map<string, Face> = installedFonts): void {
  const frames = (d.glyphs ?? []) as GlyphFrame[];
  if (!frames.length || ignore.includes('missing_glyph')) return;
  let index: Map<string, Face>;
  try { index = fonts(); } catch { return; }
  const tests = new Map<string, Test>();
  const test = (font: string): Test => {
    if (!tests.has(font)) { const f = index.get(font); let t: Test = null; if (f) { try { t = glyphTest(f); } catch { t = null; } } tests.set(font, t); }
    return tests.get(font)!;
  };
  const unread = new Set<string>();
  let skipped = 0;
  for (const fr of frames) {
    const base = fr.fonts.map((f) => ({ f, t: test(f) })), tofu = new Map<string, number[]>(), moved = new Map<string, number[]>();
    const add = (m: Map<string, number[]>, f: string, c: number) => m.set(f, [...(m.get(f) ?? []), c]);
    let unchecked = false;
    for (const ch of new Set(fr.chars)) {
      const c = ch.codePointAt(0)!;
      if (NO_GLYPH(c)) continue;
      const own = fr.at?.[ch];
      if (own) {
        const t = test(own);
        if (!t) { unread.add(own); unchecked = true; continue; }
        if (!t(c)) { add(tofu, own, c); continue; }
        // in another font than the text's, which lacks it: Missing Glyph Protection (or a manual fix) swapped the font
        if (fr.fonts.includes(own) || !base.length) continue;
        if (base.some((b) => !b.t)) { unchecked = true; continue; }
        if (base.every((b) => !b.t!(c))) add(moved, own, c);
        continue;
      }
      if (base.some((b) => !b.t)) { for (const b of base) if (!b.t) unread.add(b.f); unchecked = true; continue; }
      if (base.every((b) => !b.t!(c))) add(tofu, fr.fonts.join(', '), c);
    }
    if (unchecked) skipped++;
    if (!tofu.size && !moved.size) continue;
    const list = (cs: number[]) => { const s = cs.slice(0, 12); return `${s.map((x) => String.fromCodePoint(x)).join(' ')} (${s.map(hex).join(', ')}${cs.length > s.length ? `, +${cs.length - s.length} more` : ''})`; };
    const parts: string[] = [];
    for (const [f, cs] of tofu) parts.push(`no glyph in ${f} for ${list(cs)}: prints as empty boxes`);
    for (const [f, cs] of moved) parts.push(`${list(cs)} set in ${f} instead (${fr.fonts.join(', ')} lack${fr.fonts.length === 1 ? 's' : ''} them; Missing Glyph Protection)`);
    const c = (d.checks.missing_glyph ??= { severity: 'error', count: 0, items: [] });
    c.count++; d.summary.errors++; d.ok = false;
    if (c.items.length < d.max) c.items.push({ uuid: fr.uuid, name: fr.name, type: 'text', detail: parts.join('; ') + `. Use a font that has them${fr.partial ? ' (part of the text checked)' : ''}` });
  }
  if (skipped) {
    const c = (d.checks.missing_glyph ??= { severity: 'error', count: 0, items: [] });
    c.note = `${skipped} text frame(s) checked in part: no readable font file for ${[...unread].slice(0, 5).join(', ')}${unread.size > 5 ? ` and ${unread.size - 5} more` : ''} (a missing font, Type 1 or .dfont)`;
  }
}
