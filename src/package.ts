// documents {action: "package"}: a folder for the printer — a copy of the saved .ai, its linked files in Links/, the
// copy relinked to them, and a report of fonts, inks and preflight. Illustrator has File > Package but no script call
// for it. The original document and its file stay as they are. Font files can't be collected (C40): the report lists them.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { Ctx } from './tools/types.js';
import { ArgError, J, fail, text } from './tools/types.js';
import { errorText } from './tools/respond.js';
import { preflight } from './tools/preflight.js';
import { longPathProblem, scriptPath } from './platform.js';

interface Link { uuid: string; name?: string; path: string | null; missing?: boolean }
interface Info { name: string; path: string | null; saved: boolean; links: Link[]; fonts: string[]; embedded: number }

/** Where each linked file goes: its own name, numbered when two different files share one (also only by case). */
export function linkNames(paths: string[]): Map<string, string> {
  const out = new Map<string, string>(), taken = new Set<string>();
  for (const p of new Set(paths)) {
    const ext = extname(p), stem = basename(p, ext);
    let n = stem + ext;
    for (let k = 2; taken.has(n.toLowerCase()); k++) n = `${stem}-${k}${ext}`;
    taken.add(n.toLowerCase()); out.set(p, n);
  }
  return out;
}

export function reportText(r: { document: string; date: string; links: { file: string; from: string }[]; missing: Link[]; embedded: number; fonts: string[]; pre: any }): string {
  const list = (xs: string[]) => xs.length ? xs.map((x) => '  ' + x) : ['  none'];
  const checks = Object.entries((r.pre?.checks ?? {}) as Record<string, { severity: string; count: number; note?: string }>);
  return [
    `Package: ${r.document}`, `Made: ${r.date}`, '',
    'Fonts (not included: activate or install them)', ...list(r.fonts), '',
    `Linked files (${r.links.length})`, ...list(r.links.map((l) => l.file)),
    ...(r.missing.length ? ['', `MISSING linked files (${r.missing.length})`, ...list(r.missing.map((l) => l.path ?? l.name ?? 'unknown file'))] : []),
    `Embedded images: ${r.embedded}`, '',
    'Inks', ...list([...(r.pre?.inks?.process ?? []), ...(r.pre?.inks?.spot ?? []).map((s: string) => s + ' (spot)')]), '',
    r.pre ? `Preflight: ${r.pre.summary.errors} error(s), ${r.pre.summary.warnings} warning(s)` : 'Preflight: not run',
    ...checks.map(([k, c]) => `  ${c.severity}: ${k} ×${c.count}`), '',
  ].join('\n');
}

export async function packageDocument(a: { name?: string; path?: string }, ctx: Ctx): Promise<CallToolResult> {
  if (!a.path) throw new ArgError('package needs path (the folder to make)');
  const dir = resolve(a.path), had = existsSync(dir);
  if (had && readdirSync(dir).length) throw new ArgError(`package: ${dir} must be a new or empty folder`);
  const env = await ctx.rt.cmd<Info>('package_info', { name: a.name });
  if (!env.ok) return fail(errorText(env));
  const d = env.data!;
  if (!d.path || !/\.ai$/i.test(d.path)) throw new ArgError(`package needs a document saved as .ai: documents {action: "save", path: "….ai"} first`);
  if (!d.saved) return fail(J({ error: `Document ${d.name} has unsaved changes: save it first, then package (the package is a copy of the saved file).`, code: 'E_UNSAVED_GUARD', ran: 'no', next: 'documents {action: "save"}' }));
  const file = join(dir, basename(d.path));
  const missing = d.links.filter((l) => l.missing || !existsSync(l.path!)), found = d.links.filter((l) => !missing.includes(l));
  const names = linkNames(found.map((l) => l.path!));
  const long = [file, ...[...names.values()].map((n) => join(dir, 'Links', n))].map((p) => longPathProblem(p)).find(Boolean);
  if (long) throw new ArgError(long);
  try {
    mkdirSync(names.size ? join(dir, 'Links') : dir, { recursive: true });
    copyFileSync(d.path, file);
    for (const [from, n] of names) copyFileSync(from, join(dir, 'Links', n));
    if (names.size) {
      const r = await ctx.rt.cmd<{ relinked: number }>('package_relink', { path: file, map: [...names].map(([from, n]) => [from, scriptPath(join(dir, 'Links', n))]) });
      if (!r.ok) throw new Error(errorText(r));
      if (r.data!.relinked !== found.length) throw new Error(`only ${r.data!.relinked} of ${found.length} linked images could be pointed at the copies`);
    }
  } catch (e) {
    // never leave half a package that looks finished; the folder was empty or not there before this call
    if (had) for (const f of readdirSync(dir)) rmSync(join(dir, f), { recursive: true, force: true }); else rmSync(dir, { recursive: true, force: true });
    const m = (e as Error).message;
    return fail(m.startsWith('{') ? m : J({ error: 'package: ' + m }));
  }
  const p = await preflight.run!({}, ctx);
  let pre: any = null;
  if (!p.isError) try { pre = JSON.parse((p.content[0] as { text: string }).text); } catch { /* reported as not run */ }
  const links = [...names].map(([from, n]) => ({ file: 'Links/' + n, from }));
  writeFileSync(join(dir, 'Report.txt'), reportText({ document: d.name, date: new Date().toISOString().slice(0, 10), links, missing, embedded: d.embedded, fonts: d.fonts, pre }));
  const warnings = missing.length ? [`${missing.length} linked file(s) missing: not in the package. modify_items {refs, link: "<folder>"} finds them, then package again.`] : [];
  return text({ folder: dir, file, links, ...(missing.length ? { missing: missing.map((l) => ({ uuid: l.uuid, name: l.name, file: l.path })) } : {}), fonts: d.fonts, preflight: pre?.summary ?? 'not run', report: join(dir, 'Report.txt'), ...(warnings.length ? { warnings } : {}) });
}
