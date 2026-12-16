#!/usr/bin/env node
// Live checks for 0.9.0: error codes with ran (O2, O2+), short descriptions with status {guide: <tool>} (T1),
// find_items paint/clip filters (B9), place ppi and fit cover, get_items ppi (B10), path_ops contour (B12),
// check_doc (C14), edit_text max_width (B8).
// Needs a running Illustrator; works only in documents it creates, which it closes without saving.
//   npm run build && node test/live-090.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, assert } from './live-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PNG = join(ROOT, 'test/unit/fixtures/sample.png'); // 32 × 24 px
const { call, done } = await connect('live-090');

await call('documents', { action: 'new', width: 400, height: 300, units: 'pt', color: 'cmyk', title: 'live-090' });

// O2 + O2+: codes and ran
await call('transform_items', { refs: 'x', move: [1, 0] }, { expectError: true, check: (v) => assert(v.code === 'E_ARGS' && v.ran === 'no', JSON.stringify(v)) });
await call('modify_items', { refs: 'name:Nothing*', fill: 'none' }, { expectError: true, check: (v) => assert(v.code === 'E_REF_NOT_FOUND' && v.ran === 'yes', JSON.stringify(v)) });
await call('run_script', { code: 'var a = 1;\nnull.x = 2;' }, { expectError: true, check: (v) => assert(v.code === 'E_SCRIPT' && v.ran === 'yes' && v.line === 2, JSON.stringify(v)) });
await call('run_script', { code: 'let a = 1;' }, { expectError: true, check: (v) => assert(v.code === 'E_ES3' && v.ran === 'no', JSON.stringify(v)) });
await call('batch', { expect_doc: { name: 'not-this.ai' }, steps: [{ tool: 'create_shape', args: { shape: 'rect', x: 0, y: 0, w: 5, h: 5 } }] }, { expectError: true, check: (v) => assert(v.code === 'E_EXPECT_DOC' && v.ran === 'no', JSON.stringify(v)) });

// T1: the full description of a shortened tool
await call('status', { guide: 'preflight' }, { check: (v) => assert(/^preflight: /.test(v) && /registration_color/.test(v), String(v).slice(0, 80)) });

// B9: paint and clip filters
await call('batch', { steps: [
  { tool: 'create_shape', args: { shape: 'rect', x: 20, y: 20, w: 60, h: 40, fill: 'cmyk(0,100,100,0)', stroke: 'none', name: 'filled-only' } },
  { tool: 'create_shape', args: { shape: 'rect', x: 100, y: 20, w: 60, h: 40, fill: 'none', stroke: 'cmyk(0,0,0,100)', name: 'stroked-only' } },
  { tool: 'create_text', args: { text: 'Label', x: 20, y: 100, size: 12, name: 'label' } },
] });
await call('find_items', { filled: true, stroked: false, type: 'path' }, { check: (v) => assert(v.total === 1 && v.items[0].name === 'filled-only', JSON.stringify(v)) });
await call('find_items', { stroked: true }, { check: (v) => assert(v.items.some((i) => i.name === 'stroked-only') && !v.items.some((i) => i.name === 'filled-only'), JSON.stringify(v)) });
await call('find_items', { filled: true, type: 'text' }, { check: (v) => assert(v.total === 1, JSON.stringify(v)) });

// B10: ppi readback, fit cover
let placed;
await call('place', { path: PNG, x: 200, y: 20, w: 64 }, { check: (v, r) => {
  placed = v.uuid;
  // 32 px over 64 pt = 36 ppi: under 300 in a CMYK document
  assert(Array.isArray(v.ppi) && v.ppi[0] === 36 && v.ppi[1] === 36, 'ppi ' + JSON.stringify(v.ppi));
  assert(/below 300 for print/.test(JSON.stringify(r.content)), 'low ppi warning');
} });
await call('get_items', { refs: placed, fields: ['uuid', 'ppi'] }, { check: (v) => assert(v.items[0].ppi?.[0] === 36, JSON.stringify(v)) });
// bug #44 / A5 (quirk C42): a uuid ref to a fresh image is typed GroupItem by Illustrator; these failed with MRAP
await call('modify_items', { refs: placed, x: 210 }, { check: (v) => assert(v.count === 1, JSON.stringify(v)) });
await call('align_items', { refs: placed, horizontal: 'left', to: 'artboard' }, { check: (v) => assert(!v.error, JSON.stringify(v)) });
await call('get_items', { refs: placed, fields: ['uuid', 'type', 'file'] }, { check: (v) => assert(v.items[0].type === 'placed' && /sample\.png$/.test(v.items[0].file), JSON.stringify(v)) });
let embedded;
await call('place', { path: PNG, x: 300, y: 20, w: 32, embed: true }, { check: (v) => { embedded = v.uuid; } });
await call('get_items', { refs: embedded, fields: ['uuid', 'type', 'ppi'] }, { check: (v) => assert(v.items[0].type === 'raster' && v.items[0].ppi?.[0] === 72, JSON.stringify(v)) });
await call('modify_items', { refs: embedded, x: 320 }, { check: (v) => assert(v.count === 1, JSON.stringify(v)) });
await call('place', { path: PNG, x: 200, y: 120, w: 120, h: 40, fit: 'cover', name: 'banner' }, { check: (v) => {
  assert(v.clipped === true && v.type === 'group' && v.name === 'banner', JSON.stringify(v));
  assert(Math.abs(v.box[2] - 120) < 0.5 && Math.abs(v.box[3] - 40) < 0.5, 'box ' + JSON.stringify(v.box));
  assert(v.ppi[0] === 19, 'cover scales by 120/32: ' + JSON.stringify(v.ppi)); // 32 px over 120 pt = 19.2 ppi
} });
await call('find_items', { clipped: true }, { check: (v) => assert(v.total === 1 && v.items[0].name === 'banner', JSON.stringify(v)) });
await call('find_items', { clipping: true }, { check: (v) => assert(v.total === 1, JSON.stringify(v)) });

// C14: check_doc
await call('run_script', { check_doc: true, code: 'AIA.rect(20, 200, 10, 10, {fill: "cmyk(0,0,0,50)"}); return 1;' }, { check: (v) => assert(v.doc_delta?.items === 1 && v.doc_delta?.paths === 1 && v.doc_delta.text === undefined, JSON.stringify(v.doc_delta)) });
await call('batch', { check_doc: true, steps: [{ tool: 'run_script', args: { code: 'return 1;' } }] }, { check: (v) => assert(v.doc_delta && !Object.keys(v.doc_delta).length, JSON.stringify(v.doc_delta)) });

// B12: contour of two overlapping shapes, offset
let c1, c2;
await call('create_shape', { items: [{ shape: 'ellipse', x: 20, y: 230, w: 40, h: 40 }, { shape: 'ellipse', x: 45, y: 230, w: 40, h: 40 }], fill: 'cmyk(100,0,0,0)', stroke: 'none' }, { check: (v) => { c1 = v.items[0].uuid; c2 = v.items[1].uuid; } });
await call('path_ops', { op: 'contour', refs: [c1, c2], distance: 3, stroke_width: 0.5, name: 'cut' }, { check: (v) => {
  assert(v.count === 1 && v.items[0].name === 'cut', JSON.stringify(v));
  assert(v.items[0].box[2] > 70, 'united and offset: ' + JSON.stringify(v.items[0].box)); // 65 wide + 2 × 3
} });
await call('find_items', { name: 'cut', fields: ['uuid', 'fill', 'stroke', 'sw'] }, { check: (v) => {
  const it = v.items[0];
  assert(it && it.fill === 'none' && /cmyk\(0,0,0,100\)/.test(it.stroke) && Math.abs(it.sw - 0.5) < 0.01, JSON.stringify(it));
} });

// B8: max_width
let long;
await call('create_text', { text: 'A rather long headline for a narrow card', x: 20, y: 160, size: 24, name: 'headline' }, { check: (v) => { long = v.uuid ?? v.items?.[0]?.uuid; } });
await call('edit_text', { refs: long, max_width: 150 }, { check: (v) => {
  const f = v.fitted?.[0];
  assert(f && f.hscale === 80 && f.size < 100 && f.width <= 150.5, JSON.stringify(v));
} });
await call('edit_text', { refs: long, max_width: 500 }, { check: (v) => assert(!v.fitted, 'nothing to fit: ' + JSON.stringify(v)) });

await call('documents', { action: 'close', discard: true });
process.exit(await done() ? 1 : 0);
