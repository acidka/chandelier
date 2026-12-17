// F2 (pre-1.0): batch {dry_run} without files — check a job against the active document before it half-runs. Every
// step's arguments are already validated (schemas, ES3); here the names they use are looked up in the document
// (runtime check_names): refs match items, swatches / gradients / paragraph and character styles exist, fonts resolve
// (and to what), artboard indexes exist. Names an earlier step of the same batch creates count as present; after a
// step that switches, opens or closes a document the rest can't be checked; after a run_script step, a missing name
// is only a warning (the script may create it). Nothing is changed.
import type { Ctx } from './types.js';
import { text, fail } from './types.js';
import { errorText } from './respond.js';

interface Want { refs: Set<string>; swatches: Set<string>; gradients: Set<string>; pstyles: Set<string>; cstyles: Set<string>; fonts: Set<string> }
interface Problem { step: number; tool: string; what: string; warning?: true }
type StepIn = { tool: string; args?: Record<string, unknown>; artboard?: number };

const NAME_COLOUR = /^(swatch|gradient):(\S.*?)(@-?[\d.]+)?$/;
/** keys whose strings are text or code, never a colour */
const TEXTY = new Set(['text', 'texts', 'contents', 'code', 'find', 'replace', 'match', 'title', 'name', 'new_name', 'label', 'lines', 'data', 'say']);

/** The names one step's arguments use. */
export function namesOf(args: unknown): Want {
  const w: Want = { refs: new Set(), swatches: new Set(), gradients: new Set(), pstyles: new Set(), cstyles: new Set(), fonts: new Set() };
  const walk = (v: unknown, key: string) => {
    if (Array.isArray(v)) { for (const x of v) walk(x, key); return; }
    if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) walk(x, k); return; }
    if (typeof v !== 'string') return;
    if (key === 'refs') w.refs.add(v);
    else if (key === 'paragraph_style') w.pstyles.add(v);
    else if (key === 'character_style') w.cstyles.add(v);
    else if (key === 'font' || key === 'bold_font') w.fonts.add(v);
    const m = TEXTY.has(key) ? null : NAME_COLOUR.exec(v);
    if (m) (m[1] === 'swatch' ? w.swatches : w.gradients).add(m[2]);
  };
  walk(args, '');
  return w;
}

/** Names a step creates (so later steps may use them). */
function createdBy(s: StepIn, made: { swatches: Set<string>; gradients: Set<string>; pstyles: Set<string>; cstyles: Set<string>; items: Set<string>; layers: Set<string> }): void {
  const a = (s.args ?? {}) as Record<string, any>;
  if (s.tool === 'swatches' && (a.action === 'add' || a.action === 'update')) {
    for (const n of [a.name, a.new_name]) if (typeof n === 'string') (a.kind === 'gradient' || a.stops ? made.gradients : made.swatches).add(n);
  }
  if (s.tool === 'styles' && (a.action === 'create' || a.action === 'update')) {
    for (const n of [a.name, a.new_name]) if (typeof n === 'string') (a.kind === 'character' ? made.cstyles : made.pstyles).add(n);
  }
  if (s.tool === 'layers') for (const n of [a.name, a.new_name, ...(Array.isArray(a.names) ? a.names : [])]) if (typeof n === 'string') made.layers.add(n);
  // item names: name / items[].name anywhere in a creating step
  const walk = (v: unknown, key: string) => {
    if (Array.isArray(v)) { for (const x of v) walk(x, key); return; }
    if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) walk(x, k); return; }
    if (key === 'name' && typeof v === 'string') made.items.add(v);
  };
  if (/^(create_|place|duplicate_items|path_ops|symbols|scene|data_merge)/.test(s.tool)) walk(a, '');
}

const glob = (pat: string, s: string) => new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(s);
const DOC_SWITCH = new Set(['new', 'open', 'activate', 'close', 'save_as', 'revert']);

export async function dryRun(steps: StepIn[], ctx: Ctx, expectDoc?: Record<string, unknown>) {
  const problems: Problem[] = [], notes: string[] = [];
  const made = { swatches: new Set<string>(), gradients: new Set<string>(), pstyles: new Set<string>(), cstyles: new Set<string>(), items: new Set<string>(), layers: new Set<string>() };
  const all: Want = namesOf([]);
  const per: { i: number; w: Want; script: number | null; boardsChanged: number | null }[] = [];
  let script: number | null = null, boardsChanged: number | null = null, stopAt: number | null = null, importAt: number | null = null;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i], a = (s.args ?? {}) as Record<string, any>;
    if (stopAt !== null) break;
    const w = namesOf(a);
    // refs to earlier steps are fine; to later ones (or this one) an error; names created earlier are present
    for (const r of [...w.refs]) {
      const at = /^@(\d+)$/.exec(r);
      if (at) { if (+at[1] >= i) problems.push({ step: i, tool: s.tool, what: `ref "${r}": only earlier steps (0…${i - 1})` }); w.refs.delete(r); continue; }
      if (r.startsWith('name:') && [...made.items].some((n) => glob(r.slice(5), n))) w.refs.delete(r);
      else if (r.startsWith('layer:') && made.layers.has(r.slice(6))) w.refs.delete(r);
    }
    for (const n of [...w.swatches]) if (made.swatches.has(n) || importAt !== null) w.swatches.delete(n);
    for (const n of [...w.gradients]) if (made.gradients.has(n)) w.gradients.delete(n);
    for (const n of [...w.pstyles]) if (made.pstyles.has(n)) w.pstyles.delete(n);
    for (const n of [...w.cstyles]) if (made.cstyles.has(n)) w.cstyles.delete(n);
    for (const k of Object.keys(all) as (keyof Want)[]) for (const n of w[k]) all[k].add(n);
    per.push({ i, w, script, boardsChanged });
    createdBy(s, made);
    if (s.tool === 'run_script') script ??= i;
    if (s.tool === 'swatches' && a.action === 'import') importAt ??= i;
    if (s.tool === 'artboards' && a.action && a.action !== 'list') boardsChanged ??= i;
    if (s.tool === 'documents' && DOC_SWITCH.has(String(a.action))) { stopAt = i; if (i < steps.length - 1) notes.push(`${i + 1 === steps.length - 1 ? `step ${i + 1}` : `steps ${i + 1}–${steps.length - 1}`} not checked: step ${i} (documents ${a.action}) changes which document they run in`); }
  }
  const env = await ctx.rt.cmd<{ doc: string; artboards: number; refs: Record<string, number | string>; missing: Record<string, string[]>; fonts: Record<string, { name?: string; error?: string }> }>('check_names', {
    refs: [...all.refs], swatches: [...all.swatches], gradients: [...all.gradients], pstyles: [...all.pstyles], cstyles: [...all.cstyles], fonts: [...all.fonts],
  });
  if (!env.ok || !env.data) return { content: [{ type: 'text' as const, text: errorText(env) }], isError: true };
  const d = env.data, picked: Record<string, string> = {};
  const miss = (kind: string, n: string) => d.missing[kind]?.includes(n);
  for (const { i, w, script: sc, boardsChanged: bc } of per) {
    const tool = steps[i].tool;
    const add = (what: string) => problems.push({ step: i, tool, what: sc !== null ? `${what} (step ${sc}, a script, may create it)` : what, ...(sc !== null ? { warning: true as const } : {}) });
    for (const r of w.refs) { const v = d.refs[r]; if (typeof v === 'string') add(`ref "${r}": ${v}`); else if (v === 0 && r !== 'selection') add(`ref "${r}" matches no item`); else if (v === 0) add('ref "selection": nothing is selected'); }
    for (const n of w.swatches) if (miss('swatches', n)) add(`no swatch "${n}"`);
    for (const n of w.gradients) if (miss('gradients', n)) add(`no gradient "${n}"`);
    for (const n of w.pstyles) if (miss('pstyles', n)) add(`no paragraph style "${n}"`);
    for (const n of w.cstyles) if (miss('cstyles', n)) add(`no character style "${n}"`);
    for (const n of w.fonts) { const f = d.fonts[n]; if (f?.error) problems.push({ step: i, tool, what: f.error.split(' T')[0] }); else if (f?.name && f.name !== n) picked[n] = f.name; }
    const boards = [steps[i].artboard, (steps[i].args as any)?.artboard].filter((x): x is number => typeof x === 'number');
    if (bc === null) for (const b of boards) if (b >= d.artboards) problems.push({ step: i, tool, what: `artboard ${b} does not exist (the document has ${d.artboards})` });
  }
  if (expectDoc && typeof expectDoc.name === 'string' && expectDoc.name !== d.doc) problems.push({ step: -1, tool: 'batch', what: `expect_doc: the active document is "${d.doc}", not "${expectDoc.name}"` });
  if (script !== null) notes.push(`step ${script} and later run_script steps: only their ES3 check; what the code does isn't checked`);
  problems.sort((x, y) => x.step - y.step);
  const errors = problems.filter((p) => !p.warning).length;
  return text({
    dry_run: true, doc: d.doc, steps: steps.length, checked: per.length, ok: errors === 0,
    problems: problems.length ? problems : undefined,
    fonts: Object.keys(picked).length ? picked : undefined,
    notes: notes.length ? notes : undefined,
    changed: 'nothing',
  });
}
