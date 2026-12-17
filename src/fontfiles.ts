// Glyph coverage for preflight missing_glyph (issue #5 B6): Illustrator's scripting API tells neither where a font's
// file is (TextFont has name, family, style, axisVector) nor which characters it has. So the installed font files are
// indexed here by PostScript name (OpenType/TrueType, collections, variable-font instances), and a font's character
// map (cmap) answers which characters it lacks. Reads only the tables it needs, at their offsets: no font is loaded
// whole. The index is cached in ~/.chandelier/font-index.json and refreshed per file by size and modification time.
import { openSync, readSync, closeSync, readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';

export interface Face { file: string; index: number }
interface FileEntry { size: number; mtime: number; faces: { ps: string[]; family: string }[] }
interface Index { version: number; files: Record<string, FileEntry> }
const INDEX_VERSION = 1;

/** Where Illustrator finds fonts: the system's folders, Adobe's shared and bundled fonts, Adobe Fonts (CoreSync). */
export function fontDirs(platform: NodeJS.Platform = process.platform, home = homedir(), env: Record<string, string | undefined> = process.env): string[] {
  if (platform === 'win32') {
    const win = env.WINDIR ?? 'C:\\Windows', pf = env.ProgramFiles ?? 'C:\\Program Files', cf = env.CommonProgramFiles ?? join(pf, 'Common Files');
    const dirs = [join(win, 'Fonts'), join(cf, 'Adobe', 'Fonts'), join(env.APPDATA ?? join(home, 'AppData', 'Roaming'), 'Adobe', 'CoreSync', 'plugins', 'livetype')];
    if (env.LOCALAPPDATA) dirs.push(join(env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts'));
    try { for (const d of readdirSync(join(pf, 'Adobe'))) if (/^Adobe Illustrator/.test(d)) dirs.push(join(pf, 'Adobe', d, 'Support Files', 'Required', 'Fonts')); } catch { /* none */ }
    return dirs;
  }
  const dirs = ['/System/Library/Fonts', '/Library/Fonts', join(home, 'Library/Fonts'), '/Library/Application Support/Adobe/Fonts',
    join(home, 'Library/Application Support/Adobe/CoreSync/plugins/livetype')];
  // downloadable system fonts (PingFang variants, …): only the font assets, not the other 7 000 files there
  try { for (const d of readdirSync('/System/Library/AssetsV2')) if (/^com_apple_MobileAsset_Font/.test(d)) dirs.push(join('/System/Library/AssetsV2', d)); } catch { /* none */ }
  try { for (const d of readdirSync('/Applications')) if (/^Adobe Illustrator/.test(d)) dirs.push(join('/Applications', d, 'Adobe Illustrator.app/Contents/Required/Fonts')); } catch { /* none */ }
  return dirs;
}

class Reader {
  private fd: number;
  constructor(readonly path: string) { this.fd = openSync(path, 'r'); }
  read(off: number, len: number): Buffer {
    const b = Buffer.alloc(len);
    const n = readSync(this.fd, b, 0, len, off);
    if (n < len) throw new Error('short read');
    return b;
  }
  close(): void { closeSync(this.fd); }
}

const SFNT = new Set(['\u0000\u0001\u0000\u0000', 'OTTO', 'true', 'typ1']);

/** offsets of the faces in a font file (one, or each face of a .ttc / .otc), or [] when it isn't an sfnt */
function faceOffsets(r: Reader): number[] {
  const head = r.read(0, 12), tag = head.toString('latin1', 0, 4);
  if (tag === 'ttcf') {
    const n = head.readUInt32BE(8);
    if (n > 1000) return [];
    const offs = r.read(12, 4 * n);
    return Array.from({ length: n }, (_, i) => offs.readUInt32BE(4 * i));
  }
  return SFNT.has(tag) ? [0] : [];
}

function tables(r: Reader, off: number): Map<string, { off: number; len: number }> {
  const n = r.read(off + 4, 2).readUInt16BE(0), dir = r.read(off + 12, 16 * n), out = new Map<string, { off: number; len: number }>();
  for (let i = 0; i < n; i++) out.set(dir.toString('latin1', 16 * i, 16 * i + 4), { off: dir.readUInt32BE(16 * i + 8), len: dir.readUInt32BE(16 * i + 12) });
  return out;
}

function nameStrings(r: Reader, t: { off: number; len: number }): Map<number, string> {
  const b = r.read(t.off, Math.min(t.len, 1 << 20)), count = b.readUInt16BE(2), strOff = b.readUInt16BE(4), out = new Map<number, string>(), rank = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const p = 6 + 12 * i, plat = b.readUInt16BE(p), enc = b.readUInt16BE(p + 2), lang = b.readUInt16BE(p + 4), id = b.readUInt16BE(p + 6), len = b.readUInt16BE(p + 8), o = strOff + b.readUInt16BE(p + 10);
    if (o + len > b.length) continue;
    // Windows English first, then any Windows / Unicode, then Mac Roman
    const rk = plat === 3 && lang === 0x409 ? 3 : (plat === 3 || plat === 0 ? 2 : (plat === 1 && enc === 0 ? 1 : 0));
    if (!rk || (rank.get(id) ?? 0) >= rk) continue;
    let s: string;
    if (plat === 1) s = b.toString('latin1', o, o + len);
    else { const u = Buffer.from(b.subarray(o, o + len)); u.swap16(); s = u.toString('utf16le'); }
    out.set(id, s); rank.set(id, rk);
  }
  return out;
}

/** PostScript names of a face: name ID 6, and those of a variable font's named instances (fvar) */
function faceNames(r: Reader, off: number): { ps: string[]; family: string } | null {
  const t = tables(r, off), nt = t.get('name');
  if (!nt || !t.get('cmap')) return null;
  const names = nameStrings(r, nt), ps = new Set<string>();
  if (names.get(6)) ps.add(names.get(6)!);
  const fv = t.get('fvar');
  if (fv) {
    try {
      const b = r.read(fv.off, Math.min(fv.len, 1 << 16)), arrOff = b.readUInt16BE(4), axes = b.readUInt16BE(8), axisSize = b.readUInt16BE(10), count = b.readUInt16BE(12), instSize = b.readUInt16BE(14);
      for (let i = 0; i < count; i++) {
        const p = arrOff + axes * axisSize + i * instSize;
        if (instSize >= axes * 4 + 6 && p + instSize <= b.length) { const id = b.readUInt16BE(p + 4 + axes * 4); if (id !== 0xffff && names.get(id)) ps.add(names.get(id)!); }
      }
    } catch { /* no instances */ }
  }
  const family = names.get(16) ?? names.get(1) ?? '';
  return { ps: [...ps], family };
}

function walk(dir: string, out: string[], depth = 0): void {
  if (depth > 6) return;
  let list: import('node:fs').Dirent[];
  try { list = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of list) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out, depth + 1);
    // font files by extension; Adobe Fonts (livetype) stores them without one
    else if (e.isFile() && (/\.(otf|ttf|ttc|otc)$/i.test(e.name) || (/livetype/i.test(dir) && !/\.\w{2,5}$/.test(e.name)))) out.push(p);
  }
}

const indexPath = (home = homedir()) => join(home, '.chandelier', 'font-index.json');

/** PostScript name → face, from the installed font files; the cache is reused for files that didn't change. */
/** The faces of one font file (PostScript names and family), or [] when it isn't an OpenType / TrueType font. */
export function fontFileFaces(file: string): { ps: string[]; family: string }[] {
  let r: Reader | null = null;
  try {
    r = new Reader(file);
    return faceOffsets(r).map((off) => faceNames(r!, off)).filter((f): f is { ps: string[]; family: string } => !!f && f.ps.length > 0);
  } catch { return []; } finally { r?.close(); }
}

export function fontIndex(o: { dirs?: string[]; cache?: string | null } = {}): Map<string, Face> {
  const cachePath = o.cache === undefined ? indexPath() : o.cache;
  let old: Index = { version: INDEX_VERSION, files: {} };
  if (cachePath) { try { const j = JSON.parse(readFileSync(cachePath, 'utf8')); if (j.version === INDEX_VERSION) old = j; } catch { /* rebuild */ } }
  const files: string[] = [];
  for (const d of o.dirs ?? fontDirs()) walk(d, files);
  const next: Index = { version: INDEX_VERSION, files: {} };
  let changed = false;
  for (const f of files) {
    let st;
    try { st = statSync(f); } catch { continue; }
    const prev = old.files[f];
    if (prev && prev.size === st.size && prev.mtime === Math.round(st.mtimeMs)) { next.files[f] = prev; continue; }
    changed = true;
    const entry: FileEntry = { size: st.size, mtime: Math.round(st.mtimeMs), faces: [] };
    let r: Reader | null = null;
    try {
      r = new Reader(f);
      for (const off of faceOffsets(r)) { const n = faceNames(r, off); entry.faces.push(n ?? { ps: [], family: '' }); }
    } catch { /* not a font we can read */ } finally { r?.close(); }
    next.files[f] = entry;
  }
  if (Object.keys(old.files).some((f) => !next.files[f])) changed = true;
  if (cachePath && changed) {
    try { mkdirSync(dirname(cachePath), { recursive: true }); const tmp = cachePath + '.' + process.pid; writeFileSync(tmp, JSON.stringify(next)); renameSync(tmp, cachePath); } catch { /* read-only home: no cache */ }
  }
  const map = new Map<string, Face>();
  for (const [file, e] of Object.entries(next.files)) e.faces.forEach((fc, index) => { for (const ps of fc.ps) if (!map.has(ps)) map.set(ps, { file, index }); });
  return map;
}

/** The characters (code points) of `cps` that the face's cmap doesn't map to a glyph. */
export function missingIn(face: Face, cps: number[]): number[] {
  const has = glyphTest(face);
  return cps.filter((c) => !has(c));
}

/** has(c): does the face map code point c to a glyph? Reads the cmap once; the test runs from memory. */
export function glyphTest(face: Face): (c: number) => boolean {
  const r = new Reader(face.file);
  try {
    const off = faceOffsets(r)[face.index];
    if (off === undefined) throw new Error('no such face');
    const t = tables(r, off).get('cmap');
    if (!t) throw new Error('no cmap');
    const head = r.read(t.off, 4), n = head.readUInt16BE(2), recs = r.read(t.off + 4, 8 * n);
    // best subtable: full Unicode (format 12) first, then BMP (format 4)
    let best: { off: number; fmt: number; score: number } | null = null;
    for (let i = 0; i < n; i++) {
      const plat = recs.readUInt16BE(8 * i), enc = recs.readUInt16BE(8 * i + 2), so = t.off + recs.readUInt32BE(8 * i + 4);
      if (!(plat === 0 || (plat === 3 && (enc === 1 || enc === 10)))) continue;
      const fmt = r.read(so, 2).readUInt16BE(0), score = fmt === 12 ? 2 : (fmt === 4 ? 1 : 0);
      if (score && (!best || score > best.score)) best = { off: so, fmt, score };
    }
    if (!best) throw new Error('no Unicode cmap');
    return best.fmt === 12 ? format12(r, best.off) : format4(r, best.off);
  } finally { r.close(); }
}

function format12(r: Reader, off: number): (c: number) => boolean {
  const n = r.read(off + 12, 4).readUInt32BE(0), g = r.read(off + 16, 12 * n);
  return (c) => {
    let lo = 0, hi = n - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, s = g.readUInt32BE(12 * m), e = g.readUInt32BE(12 * m + 4);
      if (c < s) hi = m - 1; else if (c > e) lo = m + 1; else return g.readUInt32BE(12 * m + 8) + (c - s) !== 0;
    }
    return false;
  };
}

function format4(r: Reader, off: number): (c: number) => boolean {
  const len = r.read(off + 2, 2).readUInt16BE(0), b = r.read(off, len), seg = b.readUInt16BE(6) / 2;
  const endAt = 14, startAt = endAt + 2 * seg + 2, deltaAt = startAt + 2 * seg, rangeAt = deltaAt + 2 * seg;
  return (c) => {
    if (c > 0xffff) return false;
    let lo = 0, hi = seg - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, end = b.readUInt16BE(endAt + 2 * m), start = b.readUInt16BE(startAt + 2 * m);
      if (c > end) lo = m + 1;
      else if (c < start) hi = m - 1;
      else {
        const delta = b.readInt16BE(deltaAt + 2 * m), ro = b.readUInt16BE(rangeAt + 2 * m);
        if (!ro) return ((c + delta) & 0xffff) !== 0;
        const at = rangeAt + 2 * m + ro + 2 * (c - start);
        if (at + 2 > b.length) return false;
        const gid = b.readUInt16BE(at);
        return gid !== 0 && ((gid + delta) & 0xffff) !== 0;
      }
    }
    return false;
  };
}

/** Characters that don't need a glyph: controls, spaces and separators Illustrator draws without one. */
export const NO_GLYPH = (c: number) => c < 0x20 || c === 0x7f || (c >= 0x2028 && c <= 0x2029) || c === 0xfeff || (c >= 0x200b && c <= 0x200f) || c === 0x3 || c === 0xa0;

let memo: { at: number; map: Map<string, Face> } | null = null;
/** fontIndex for a running server: built once, refreshed after 5 minutes (fonts installed meanwhile). */
export function installedFonts(now = Date.now()): Map<string, Face> {
  if (!memo || now - memo.at > 5 * 60_000) memo = { at: now, map: fontIndex() };
  return memo.map;
}
