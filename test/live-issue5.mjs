#!/usr/bin/env node
// Live checks for the issue #5 findings fixed in 0.8.12 (docs/issue-5-plan.md): unreadable fonts, JSON-safe
// truncation, ungroup of clipped groups, PDF preset choice, PNG alpha, blank exports, point text past the artboard,
// data_merge warnings, path_ops replaced uuids, preflight missing_glyph, the ES3 check, a document switch warning, the
// retry breaker.
// Needs a running Illustrator; works only in documents it creates, which it closes without saving.
//   npm run build && node test/live-issue5.mjs
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { connect, assert, txt } from './live-lib.mjs';

const { call, done } = await connect('live-issue5');
const tmp = mkdtempSync(join(tmpdir(), 'chandelier-issue5-'));
const pngType = (f) => readFileSync(f)[25];

await call('documents', { action: 'new', width: 232, height: 346, units: 'pt', color: 'cmyk', artboards: 3, columns: 3, spacing: 20, title: 'live-issue5' });
await call('configure', { artboard: 0 });

// A1: three unreadable font entries (as MiSans VF on Illustrator 31) no longer break font lookups
await call('run_script', { code: 'AIA.fontAt = function (i) { if (i < 3) throw new Error("GFKU"); return app.textFonts[i]; }; return true;' });
await call('fonts', { query: 'Arial', limit: 3 }, { check: (v, r) => { assert(v.skipped === 3, 'skipped: ' + v.skipped); assert(v.fonts.length, 'fonts found'); assert(/skipped.*scripts cannot read them, the font still works/.test(txt(r)), 'warning'); } });
await call('fonts', { resolve: 'Arial Bold' }, { check: (v) => assert(/Arial/.test(v.name), 'resolved: ' + v.name) });
await call('create_text', { text: 'Font check', x: 10, y: 40, font: 'Arial Bold', size: 12, name: 'font-check' });
await call('run_script', { code: 'AIA.fontAt = function (i) { return app.textFonts[i]; }; return true;' });
// C37: text set in a font whose .name throws (its .family and .style read): reported as "Family Style", not missing
await call('create_text', { text: 'Font check 2', x: 10, y: 60, font: 'Arial Bold', size: 12, name: 'font-check-2' });
await call('run_script', { code: 'AIA.psName = function (f) { var n = String(f.name); if (n === "Arial-BoldMT") throw new Error("GFKU"); return n; }; return true;' });
await call('find_items', { font: 'Arial Bold', fields: ['name', 'font'] }, { check: (v) => assert(v.items.length === 2 && v.items[0].font === 'Arial Bold', JSON.stringify(v.items)) });
await call('preflight', {}, { check: (v) => assert(!v.checks.missing_font, 'no false missing_font: ' + JSON.stringify(v.checks.missing_font)) });
await call('edit_text', { refs: ['name:font-check', 'name:font-check-2'], join: 'all' });
// such a font can be chosen by family and style; every reader and the PDF export's variable-font warning name it so
let vf = null;
await call('run_script', { code: `var v = null;
  for (var i = 0; i < app.textFonts.length && !v; i++) { var f = app.textFonts[i]; try { if (f.axisVector && f.axisVector.length) v = f; } catch (e) {} }
  var bad = { 'Arial-BoldMT': 1, 'Arial-BoldItalicMT': 1 }; if (v) bad[v.name] = 1;
  AIA.psName = function (f) { var n = String(f.name); if (bad.hasOwnProperty(n)) throw new Error("GFKU"); return n; };
  return v ? v.family + ' ' + v.style : null;` }, { check: (v) => { vf = v.result ?? null; } });
await call('fonts', { resolve: 'Arial Bold Italic' }, { check: (v) => assert(v.name === 'Arial Bold Italic', 'resolved: ' + v.name) });
await call('create_text', { text: 'Font check 3', x: 10, y: 80, font: 'Arial Bold Italic', size: 12, name: 'font-check-3' });
await call('run_script', { code: 'return String(AIA.find("font-check-3").textRange.characterAttributes.textFont.name);' }, { check: (v) => assert(v.result === 'Arial-BoldItalicMT', 'the font really set: ' + v.result) });
if (vf) await call('create_text', { text: 'Variable', x: 10, y: 100, font: vf, size: 12, name: 'font-check-4' });
else console.log('skip: no variable font installed');
await call('document_info', {}, { check: (v) => assert(v.fonts['Arial Bold Italic'] && (!vf || v.fonts[vf]), JSON.stringify(v.fonts)) });
await call('preflight', {}, { check: (v) => assert(!v.checks.missing_font && (!vf || v.checks.variable_font), JSON.stringify(v.checks)) });
if (vf) await call('export', { format: 'pdf', path: join(tmp, 'vf.pdf'), artboards: [0] }, { check: (v, r) => assert(txt(r).includes(`Variable fonts in use (${vf})`), txt(r).slice(0, 400)) });
await call('delete_items', { refs: vf ? ['name:font-check-3', 'name:font-check-4'] : 'name:font-check-3' });
await call('run_script', { code: 'AIA.psName = function (f) { return String(f.name); }; return true;' });

// A2: a reply over 20 000 characters stays valid JSON
await call('create_shape', { items: Array.from({ length: 300 }, (_, i) => ({ x: (i % 20) * 6, y: Math.floor(i / 20) * 6, w: 5, h: 5, name: 'dot' })), fill: 'cmyk(0,0,0,20)', stroke: 'none' });
await call('find_items', { type: 'path', limit: 300, fields: ['uuid', 'type', 'name', 'box', 'layer', 'parent', 'fill', 'stroke', 'sw', 'opacity', 'artboard'] }, { check: (v, r) => {
  const t = r.content[0].text;
  assert(t.length <= 20_000, 'within budget: ' + t.length);
  assert(typeof v === 'object', 'parses as JSON');
  assert(v.truncated?.cuts?.[0]?.path === 'items', 'truncated says what: ' + JSON.stringify(v.truncated));
} });
await call('delete_items', { refs: 'name:dot' });

// A3: ungroup of a clipped group: refused without release_clip, kept with false, released with true
const mk = async (n) => {
  await call('create_shape', { shape: 'rect', x: 20, y: 20, w: 80, h: 80, fill: 'cmyk(100,0,0,0)', stroke: 'none', name: `art${n}` });
  await call('create_shape', { shape: 'ellipse', x: 30, y: 30, w: 50, h: 50, fill: 'none', stroke: 'none', name: `mask${n}` });
  const r = await call('arrange_items', { action: 'clip', refs: [`name:art${n}`, `name:mask${n}`], mask: `name:mask${n}`, name: `clip${n}` });
  return JSON.parse(r.content[0].text).items[0].uuid;
};
const g1 = await mk(1);
await call('arrange_items', { action: 'ungroup', refs: g1 }, { expectError: true, check: (v) => assert(/Clipped group.*release_clip/.test(JSON.stringify(v)), 'refusal names release_clip') });
await call('arrange_items', { action: 'ungroup', refs: g1, release_clip: false }, { check: (v) => assert(v.kept_clipped?.[0] === g1, 'kept: ' + JSON.stringify(v)) });
await call('get_items', { refs: g1, fields: ['clipped'] }, { check: (v) => assert(v.items[0].clipped === true, 'still clipped') });
await call('arrange_items', { action: 'ungroup', refs: g1, release_clip: true }, { check: (v) => assert(v.count === 2, 'two items out') });
await call('get_items', { refs: 'name:mask1', fields: ['clipping'] }, { check: (v) => assert(!v.items[0].clipping, 'mask released') });

// B12: path_ops says which inputs it replaced
await call('create_shape', { items: [{ shape: 'rect', x: 120, y: 20, w: 60, h: 40, name: 'u1' }, { shape: 'rect', x: 150, y: 30, w: 60, h: 40, name: 'u2' }], fill: 'cmyk(0,0,0,100)', stroke: 'none' });
const ins = JSON.parse((await call('find_items', { name: 'u?' })).content[0].text).items.map((i) => i.uuid);
await call('path_ops', { op: 'unite', refs: ['name:u1', 'name:u2'] }, { check: (v) => assert(ins.every((u) => v.replaced?.includes(u)), 'replaced: ' + JSON.stringify(v.replaced) + ' of ' + ins) });

// B8: point text that reaches past its artboard is reported; growing text warns
const pt = await call('create_text', { text: 'Department of long names', x: 150, y: 200, size: 14, name: 'pt-long' }, { check: (v, r) => {
  assert(v.off_artboard?.length === 1, 'off_artboard: ' + JSON.stringify(v));
  assert(/reach past the artboard/.test(txt(r)), 'warning');
} });
await call('create_text', { text: 'Dept', x: 10, y: 300, size: 10, name: 'pt-short' }, { check: (v) => assert(!v.off_artboard, 'inside: no off_artboard') });
await call('edit_text', { refs: 'name:pt-short', contents: 'Department of Quality and Long Names' }, { check: (v, r) => assert(/grew wider/.test(txt(r)), 'grew warning: ' + txt(r).slice(0, 300)) });
await call('preflight', {}, { check: (v) => assert(/crosses the artboard edge/.test(JSON.stringify(v)), 'preflight: ' + JSON.stringify(v).slice(0, 300)) });

// A4a: PDF presets: an unknown one is refused with the installed names; none given picks an installed X-4 or the default
await call('export', { format: 'pdf', path: join(tmp, 'bad.pdf'), artboards: [0], preset: '[No Such Preset]' }, { expectError: true, check: (v) => assert(/not installed.*Installed:/.test(String(v)), String(v).slice(0, 200)) });
assert(!existsSync(join(tmp, 'bad.pdf')), 'no file for a refused preset');
await call('export', { format: 'pdf', path: join(tmp, 'ok.pdf'), artboards: [0] }, { check: (v) => assert(v.files?.[0]?.pages === 1, 'pdf written') });

// B7: a blank artboard is reported
await call('export', { format: 'png', path: join(tmp, 'blank.png'), artboards: [2] }, { check: (v) => {
  assert(v.files[0].blank === true, 'blank: ' + JSON.stringify(v.files[0]));
  assert(/one colour/.test(JSON.stringify(v.warnings)), 'warning');
} });

// A4b: transparent PNGs of items have alpha, also for an item that fills its box
await call('create_shape', { shape: 'rect', x: 10, y: 10, w: 100, h: 60, fill: 'cmyk(0,100,100,0)', stroke: 'none', name: 'solid' });
const alphaDir = join(tmp, 'alpha');
await call('export', { format: 'png', refs: ['name:solid', 'name:pt-long'], each: true, dpi: 300, background: 'transparent', path: alphaDir }, { check: (v) => {
  for (const f of v.files) assert(pngType(f.path) === 6, `${f.path}: colour type ${pngType(f.path)}`);
} });

await call('delete_items', { refs: ['name:pt-long', 'name:pt-short'] }); // they reach into artboard 1

// B11: data_merge: no placeholders → dry_run warns; grid cells past a card-sized artboard → reported
await call('artboards', { action: 'activate', index: 1 });
await call('configure', { artboard: 1 });
await call('create_shape', { shape: 'rect', x: 10, y: 10, w: 200, h: 300, fill: 'cmyk(0,0,0,10)', stroke: 'none', name: 'card-bg' });
await call('data_merge', { artboard: 1, rows: [{ name: 'A' }, { name: 'B' }], dry_run: true }, { check: (v) => assert(/no \{\{field\}\} placeholders/.test(JSON.stringify(v.warnings)), JSON.stringify(v).slice(0, 300)) });
await call('create_text', { text: '{{name}}', x: 20, y: 40, size: 12 });
await call('data_merge', { artboard: 1, rows: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], mode: 'grid', grid: { cols: 2, rows: 2, dx: 260, dy: 380 }, dry_run: true }, { check: (v) => {
  assert(JSON.stringify(v.grid_outside) === '[2,3,4]', 'grid_outside: ' + JSON.stringify(v.grid_outside));
  assert(/reach past the artboard/.test(JSON.stringify(v.warnings)), 'warning');
} });
await call('configure', { artboard: 0 });

// B6: preflight missing_glyph: CJK and an astral character in Arial (Illustrator moves them to a fallback font or
// leaves empty boxes); the same characters in PingFang, and plain Latin in Arial, pass
await call('create_text', { text: 'Dept 中\u3400\ud840\udc00', x: 10, y: 60, font: 'ArialMT', size: 12, name: 'glyph-bad' });
await call('create_text', { text: 'Dept 中文', x: 10, y: 90, font: 'PingFangSC-Regular', size: 12, name: 'glyph-ok' });
await call('create_text', { text: 'Plain Latin', x: 10, y: 120, font: 'ArialMT', size: 12, name: 'glyph-latin' });
await call('preflight', {}, { check: (v) => {
  const g = v.checks.missing_glyph;
  console.log('     missing_glyph:', JSON.stringify(g));
  assert(g && g.items.some((i) => i.name === 'glyph-bad' && /U\+3400|U\+20000/.test(i.detail)), 'glyph-bad reported');
  assert(!g.items.some((i) => i.name === 'glyph-ok' || i.name === 'glyph-latin'), 'PingFang and Latin pass');
} });
await call('preflight', { ignore: ['missing_glyph'] }, { check: (v) => assert(!v.checks.missing_glyph, 'ignored') });

// C13: code that isn't ES3 is refused before Illustrator; an ES5 library call gets a hint
await call('run_script', { code: 'let x = 1;\nreturn x;' }, { expectError: true, check: (v) => assert(/not run: .*use var/.test(v.error) && v.line === 1, JSON.stringify(v)) });
await call('run_script', { code: 'var a = [1, 2];\nreturn a.map(function (v) { return v * 2; });' }, { expectError: true, check: (v) => assert(/for loop/.test(v.hint ?? ''), JSON.stringify(v)) });

// C15: the same failing call is refused the 4th time; other code still runs
const failing = { code: 'throw new Error("probe " + "fail");' };
for (let i = 0; i < 3; i++) await call('run_script', failing, { expectError: true });
await call('run_script', failing, { expectError: true, check: (v) => assert(/not run: this exact run_script call failed 3 times/.test(String(v)), String(v)) });
await call('run_script', { code: 'return 1;' }, { check: (v) => assert(v.result === 1, 'other code runs') });

// C14: a script that switches documents is reported
await call('documents', { action: 'new', width: 100, height: 100, units: 'pt', title: 'live-issue5-b' });
await call('run_script', { code: 'for (var i = 0; i < app.documents.length; i++) if (app.documents[i].name.indexOf("live-issue5") === 0 && app.documents[i] !== app.activeDocument) { app.documents[i].activate(); break; } return app.activeDocument.name;' }, { check: (v, r) => assert(/active document changed during this call/.test(txt(r)), txt(r).slice(0, 300)) });
await call('documents', { action: 'close', name: 'live-issue5-b', discard: true });

await call('documents', { action: 'close', discard: true });
rmSync(tmp, { recursive: true, force: true });
process.exit(await done() ? 1 : 0);
