// Issue #5 B6: the font files behind preflight missing_glyph: index by PostScript name, cmap coverage, the check.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fontIndex, missingIn, NO_GLYPH, fontFileFaces } from '../../src/fontfiles.js';
import { installFont, userFontDir } from '../../src/fontinstall.js';
import { glyphCheck } from '../../src/tools/preflight.js';

const u16 = (v: number) => { const b = Buffer.alloc(2); b.writeUInt16BE(v); return b; };
const u32 = (v: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(v); return b; };

function nameTable(ps: string, family: string): Buffer {
  const enc = (s: string) => { const b = Buffer.from(s, 'utf16le'); b.swap16(); return b; };
  const strs = [[1, enc(family)], [6, enc(ps)]] as const;
  let off = 0;
  const recs = strs.map(([id, b]) => { const r = Buffer.concat([u16(3), u16(1), u16(0x409), u16(id), u16(b.length), u16(off)]); off += b.length; return r; });
  return Buffer.concat([u16(0), u16(strs.length), u16(6 + 12 * strs.length), ...recs, ...strs.map(([, b]) => b)]);
}
/** format 4: one segment per [start, end] (delta maps to glyph 1…), plus the 0xFFFF terminator */
export function cmap4(ranges: [number, number][]): Buffer {
  const segs = [...ranges, [0xffff, 0xffff] as [number, number]], n = segs.length;
  const sub = Buffer.concat([u16(4), u16(16 + 8 * n), u16(0), u16(2 * n), u16(0), u16(0), u16(0),
    ...segs.map(([, e]) => u16(e)), u16(0), ...segs.map(([s]) => u16(s)), ...segs.map(([s], i) => u16(i === n - 1 ? 1 : (1 - s + 0x10000) & 0xffff)), ...segs.map(() => u16(0))]);
  return Buffer.concat([u16(0), u16(1), u16(3), u16(1), u32(12), sub]);
}
function cmap12(ranges: [number, number][]): Buffer {
  const sub = Buffer.concat([u16(12), u16(0), u32(16 + 12 * ranges.length), u32(0), u32(ranges.length), ...ranges.flatMap(([s, e]) => [u32(s), u32(e), u32(1)])]);
  return Buffer.concat([u16(0), u16(1), u16(3), u16(10), u32(12), sub]);
}
export function font(ps: string, cmap: Buffer): Buffer {
  const tabs = [['cmap', cmap], ['name', nameTable(ps, ps.split('-')[0])]] as const;
  let off = 12 + 16 * tabs.length;
  const dir = tabs.map(([tag, b]) => { const r = Buffer.concat([Buffer.from(tag, 'latin1'), u32(0), u32(off), u32(b.length)]); off += b.length; return r; });
  return Buffer.concat([u32(0x00010000), u16(tabs.length), u16(0), u16(0), u16(0), ...dir, ...tabs.map(([, b]) => b)]);
}

const dir = mkdtempSync(join(tmpdir(), 'fontfiles-'));
mkdirSync(join(dir, 'Fonts'));
writeFileSync(join(dir, 'Fonts', 'Latin.ttf'), font('Latin-Regular', cmap4([[0x20, 0x7e], [0x410, 0x44f]])));
writeFileSync(join(dir, 'Fonts', 'Han.otf'), font('Han-Regular', cmap12([[0x20, 0x7e], [0x4e00, 0x9fff], [0x20000, 0x2a6df]])));
writeFileSync(join(dir, 'Fonts', 'notes.txt'), 'not a font');
const index = fontIndex({ dirs: [join(dir, 'Fonts')], cache: join(dir, 'index.json') });

describe('font files', () => {
  it('indexes faces by PostScript name, and reuses the cache', () => {
    expect([...index.keys()].sort()).toEqual(['Han-Regular', 'Latin-Regular']);
    expect(fontIndex({ dirs: [join(dir, 'Fonts')], cache: join(dir, 'index.json') }).get('Han-Regular')?.file).toMatch(/Han\.otf$/);
  });
  it('format 4 and format 12 character maps', () => {
    const cps = [0x41, 0x416, 0x4e2d, 0x3400, 0x20000];
    expect(missingIn(index.get('Latin-Regular')!, cps)).toEqual([0x4e2d, 0x3400, 0x20000]);
    expect(missingIn(index.get('Han-Regular')!, cps)).toEqual([0x416, 0x3400]);
  });
  it('controls and line separators need no glyph', () => expect([0x0d, 0x2028, 0x41].filter(NO_GLYPH)).toEqual([0x0d, 0x2028]));
});

describe('preflight missing_glyph', () => {
  const report = (glyphs: unknown[]) => ({ ok: true, summary: { errors: 0 }, checks: {} as any, max: 20, glyphs });
  it('a character its own font lacks: empty boxes', () => {
    const d = report([
      { uuid: '1', fonts: ['Latin-Regular'], chars: 'Dept 中㐀', at: { '中': 'Latin-Regular', '㐀': 'Latin-Regular' } },
      { uuid: '3', fonts: ['Han-Regular'], chars: '中㐀', at: { '中': 'Han-Regular', '㐀': 'Han-Regular' } },
    ]);
    glyphCheck(d, [], () => index);
    expect(d.ok).toBe(false);
    expect(d.checks.missing_glyph.items.map((i: any) => i.uuid)).toEqual(['1', '3']);
    expect(d.checks.missing_glyph.items[0].detail).toContain('no glyph in Latin-Regular for 中 㐀 (U+4E2D, U+3400): prints as empty boxes');
    expect(d.checks.missing_glyph.items[1].detail).toContain('no glyph in Han-Regular for 㐀 (U+3400)');
  });
  it('a character moved to another font by Missing Glyph Protection', () => {
    const d = report([{ uuid: '2', fonts: ['Latin-Regular'], chars: 'Ж中𠀀', at: { 'Ж': 'Latin-Regular', '中': 'Han-Regular', '𠀀': 'Han-Regular' } }]);
    glyphCheck(d, [], () => index);
    expect(d.checks.missing_glyph.items[0].detail).toContain('中 𠀀 (U+4E2D, U+20000) set in Han-Regular instead (Latin-Regular lacks them; Missing Glyph Protection)');
  });
  it('a font set on purpose for some characters is fine', () => {
    const d = report([{ uuid: '4', fonts: ['Latin-Regular', 'Han-Regular'], chars: 'A中', at: { '中': 'Han-Regular' } }]);
    glyphCheck(d, [], () => index);
    expect(d.ok).toBe(true);
  });
  it('a font without a file is not guessed at: noted', () => {
    const d = report([{ uuid: '9', fonts: ['MissingFont-Bold'], chars: 'A中', at: { '中': 'MissingFont-Bold' } }]);
    glyphCheck(d, [], () => index);
    expect(d.ok).toBe(true);
    expect(d.checks.missing_glyph.count).toBe(0);
    expect(d.checks.missing_glyph.note).toMatch(/MissingFont-Bold/);
  });
  it('ignore', () => {
    const d = report([{ uuid: '1', fonts: ['Latin-Regular'], chars: '中', at: { '中': 'Latin-Regular' } }]);
    glyphCheck(d, ['missing_glyph'], () => index);
    expect(d.checks.missing_glyph).toBeUndefined();
  });
});

describe('fonts {install}', () => {
  const src = join(dir, 'Brand-Bold.otf');
  writeFileSync(src, font('Brand-Bold', cmap4([[0x20, 0x7e]])));
  it('reads the file\'s PostScript names, copies it once, refuses a different file of the same name', () => {
    expect(fontFileFaces(src)).toEqual([{ ps: ['Brand-Bold'], family: 'Brand' }]);
    const to = join(dir, 'user-fonts');
    const r = installFont(src, { platform: 'darwin', dir: to });
    expect(r).toMatchObject({ to: join(to, 'Brand-Bold.otf'), ps: ['Brand-Bold'], family: 'Brand' });
    expect(r.already).toBeUndefined();
    expect(installFont(src, { platform: 'darwin', dir: to }).already).toBe(true);
    writeFileSync(join(to, 'Other.otf'), 'x');
    writeFileSync(join(dir, 'Other.otf'), font('Other-Regular', cmap4([[0x20, 0x7e]])));
    expect(() => installFont(join(dir, 'Other.otf'), { platform: 'darwin', dir: to })).toThrow(/different file: not replacing/);
  });
  it('refuses what is not a font, and registers the font for the user on Windows', () => {
    expect(() => installFont(join(dir, 'Fonts', 'notes.txt'))).toThrow(/\.otf, \.ttf/);
    writeFileSync(join(dir, 'fake.ttf'), 'not a font');
    expect(() => installFont(join(dir, 'fake.ttf'), { dir: join(dir, 'x') })).toThrow(/not an OpenType or TrueType/);
    const calls: string[][] = [];
    installFont(src, { platform: 'win32', dir: join(dir, 'win-fonts'), exec: (c, a) => calls.push([c, ...a]) });
    expect(calls[0]).toEqual(['reg', 'add', 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts', '/v', 'Brand (OpenType)', '/t', 'REG_SZ', '/d', join(dir, 'win-fonts', 'Brand-Bold.otf'), '/f']);
    expect(userFontDir('win32', 'C:/Users/u', { LOCALAPPDATA: 'C:/L' })).toBe(join('C:/L', 'Microsoft', 'Windows', 'Fonts'));
    expect(userFontDir('darwin', '/Users/u', {})).toBe(join('/Users/u', 'Library', 'Fonts'));
  });
});
