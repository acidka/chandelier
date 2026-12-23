#!/usr/bin/env node
// Live check of path_ops simplify, blend and flatten: one-step actions (quirk C48). Shape, spots and overprint kept,
// nothing left in the Actions panel. Needs a running Illustrator; works only in a document it creates.
//   npm run build && node test/live-actions.mjs   (SHOW=1: previews into the temp folder)
import { readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, assert } from './live-lib.mjs';
import { decodePng, encodePng } from '../dist/image.js';

const { client, call, done } = await connect('live-actions');
const js = async (code, check) => { const r = await client.callTool({ name: 'run_script', arguments: { code, timeout: 30 } }); const v = JSON.parse(r.content[0].text); assert(!v.error, v.error); check?.(v.result); return v.result; };
const png = async (name) => { const r = await client.callTool({ name: 'preview', arguments: { max_px: 900 } }); const b = Buffer.from(r.content.find((c) => c.type === 'image').data, 'base64'); if (process.env.SHOW) { const f = join(tmpdir(), `live-actions-${name}.png`); writeFileSync(f, b); console.log('     ' + f); } return b; };
const SETS = 'var o=[],i,n;for(i=1;i<200;i++){n=app.preferences.getStringPreference("plugin/Action/SavedSets/set-"+i+"/name");if(!n)break;o.push(n)}return o.join("|");';
const LEAVES = (name) => `var o=[],r=AIA.refs(${JSON.stringify(name)})[0];AIA.walk(function(q){if(q.typename==="PathItem")o.push([AIA.colorStr(q.fillColor),q.fillOverprint,q.opacity,String(q.blendingMode)].join(" "))},r);return o;`;
let open = 'live-actions';
try {
  await call('documents', { action: 'new', width: 500, height: 400, units: 'pt', title: open });
  await call('swatches', { action: 'add', name: 'Gold', kind: 'spot', color: 'cmyk(0,30,90,10)' });
  const before = await js(SETS);

  // ── simplify ──
  const wave = Array.from({ length: 120 }, (_, i) => [20 + i * 3, 60 + 30 * Math.sin(i / 10) + (i % 2) * 0.6]);
  const ring = (cx, cy, r) => Array.from({ length: 90 }, (_, i) => [cx + (r + (i % 2) * 0.3) * Math.cos(i / 14.324), cy + (r + (i % 2) * 0.3) * Math.sin(i / 14.324)]);
  let uuid;
  await call('create_path', { points: wave, stroke: 'cmyk(0,0,0,100)', fill: 'none', name: 'Wave' }, { check: (v) => { uuid = v.items[0].uuid; } });
  await call('create_path', { items: [{ points: ring(420, 50, 25), closed: true, name: 'R1' }, { points: ring(420, 110, 25), closed: true, name: 'R2' }], fill: 'cmyk(0,100,0,0)', stroke: 'none' });
  await call('arrange_items', { action: 'group', refs: ['name:R1', 'name:R2'], name: 'Rings' });
  await call('path_ops', { op: 'simplify', refs: 'name:Wave' }, { check: (v) => {
    assert(v.items[0].uuid === uuid && v.points[0] === 120 && v.points[1] < 80, JSON.stringify(v));
    assert(Math.abs(v.items[0].box[2] - 357.7) < 1 && !v.replaced, 'the shape stays: ' + v.items[0].box);
  } });
  await call('path_ops', { op: 'simplify', refs: 'name:Rings', precision: 30 }, { check: (v) => assert(v.items[0].name === 'Rings' && v.points[0] === 180 && v.points[1] < 90, 'in a group ' + JSON.stringify(v)) });
  await call('create_text', { text: 'abc', x: 20, y: 130, font: 'Arial', size: 12, name: 'Txt' });
  await call('path_ops', { op: 'simplify', refs: 'name:Txt' }, { expectError: true });

  // ── blend ──
  await call('create_shape', { items: [{ x: 20, y: 160, w: 30, h: 30, fill: 'swatch:Gold', name: 'B1' }, { shape: 'ellipse', x: 200, y: 160, w: 30, h: 30, fill: 'cmyk(100,0,0,0)', name: 'B2' }], stroke: 'none' });
  await call('path_ops', { op: 'blend', refs: 'name:B1', steps: 3 }, { expectError: true });
  await call('path_ops', { op: 'blend', refs: ['name:B1', 'name:B2'], steps: 3, name: 'Blend' }, { check: (v) => assert(v.count === 1 && v.items[0].name === 'Blend', JSON.stringify(v)) });
  await call('path_ops', { op: 'blend', refs: 'name:Blend', steps: 7 }, { check: (v) => assert(v.count === 1, 'new steps') });
  // an ordinary item expanded in the same call is kept
  await call('create_shape', { x: 300, y: 160, w: 30, h: 30, fill: 'cmyk(0,0,100,0)', stroke: 'none', name: 'Plain' });
  await call('path_ops', { op: 'expand', refs: ['name:Blend', 'name:Plain'] }, { check: (v) => assert(v.count === 2, 'blend and plain item: ' + JSON.stringify(v)) });
  await js('return AIA.refs("name:Blend")[0].pageItems.length;', (n) => assert(n === 9, '2 + 7 shapes: ' + n));

  // ── flatten ──
  await call('create_shape', { stroke: 'none', items: [
    { x: 20, y: 220, w: 80, h: 60, fill: 'swatch:Gold', name: 'G1' }, { x: 60, y: 240, w: 80, h: 60, fill: 'cmyk(100,0,0,0)', opacity: 50, name: 'G2' },
    { x: 180, y: 220, w: 80, h: 60, fill: 'cmyk(0,0,100,0)', name: 'O1' }, { x: 220, y: 240, w: 80, h: 60, fill: 'cmyk(0,0,0,100)', name: 'O2' },
    { x: 340, y: 220, w: 80, h: 60, fill: 'cmyk(0,0,100,0)', name: 'Under' }, { x: 380, y: 240, w: 80, h: 60, fill: 'cmyk(100,0,0,0)', opacity: 50, name: 'Lone' }] });
  await js('AIA.refs("name:O2")[0].fillOverprint=true;');
  await png('before');
  await call('path_ops', { op: 'flatten', refs: ['name:G1', 'name:G2'], name: 'Flat' }, { check: (v, r) => assert(v.count === 1 && v.items[0].name === 'Flat' && v.replaced.length === 2 && !/overlap/.test(JSON.stringify(r)), JSON.stringify(r)) });
  await js(LEAVES('name:Flat'), (l) => {
    assert(l.every((x) => / 100 BlendModes.NORMAL$/.test(x)), 'opaque: ' + l);
    assert(l.some((x) => /^swatch:Gold@50 false/.test(x)) && l.some((x) => /^cmyk\(50.*\) true/.test(x)), 'the spot stays a spot, cyan overprints it: ' + l);
  });
  await call('path_ops', { op: 'flatten', refs: ['name:O1', 'name:O2'], name: 'Over' });
  await js(LEAVES('name:Over'), (l) => assert(l.some((x) => /^cmyk\(0,0,0,100\) true/.test(x)), 'overprint kept: ' + l));
  await call('path_ops', { op: 'flatten', refs: 'name:Lone' }, { check: (v, r) => assert(/overlap art outside refs \(Under\)/.test(JSON.stringify(r)), 'warned ' + JSON.stringify(r)) });
  await png('after');

  // the printed plates stay the same: an image, live text and a spot under transparent shapes. Edges are smoothed
  // differently (thin lines); a solid 4 x 4 px block may not change by more than 5 %
  await call('documents', { action: 'close', name: open, discard: true });
  await call('documents', { action: 'new', width: 240, height: 120, units: 'pt', title: open });
  await call('swatches', { action: 'add', name: 'Gold', kind: 'spot', color: 'cmyk(0,30,90,10)' });
  const img = join(tmpdir(), 'live-actions-grey.png');
  writeFileSync(img, encodePng({ w: 50, h: 50, rgb: new Uint8Array(7500).fill(120) }));
  await call('place', { path: img, x: 10, y: 10, w: 80, name: 'J1' });
  await call('create_text', { text: 'Flat text', x: 30, y: 50, font: 'Arial', size: 24, name: 'J2' });
  await call('create_shape', { stroke: 'none', items: [{ x: 50, y: 20, w: 90, h: 50, fill: 'cmyk(0,100,0,0)', opacity: 40, name: 'J3' }, { x: 150, y: 10, w: 50, h: 50, fill: 'swatch:Gold', name: 'J4' }, { x: 170, y: 30, w: 50, h: 50, fill: 'cmyk(100,0,0,0)', opacity: 50, name: 'J5' }] });
  const plates = async () => { const o = {}; for (const plate of ['C', 'M', 'Y', 'K']) { const r = await client.callTool({ name: 'preview', arguments: { plate, max_px: 720 } }); o[plate] = decodePng(Buffer.from(r.content.find((c) => c.type === 'image').data, 'base64')); } return o; };
  const a = await plates();
  await call('path_ops', { op: 'flatten', refs: 'name:J*' }, { check: (v) => assert(v.count === 1, JSON.stringify(v)) });
  const b = await plates();
  for (const p in a) {
    const { w, h } = a[p], off = (x, y) => Math.abs(a[p].rgb[(y * w + x) * 3] - b[p].rgb[(y * w + x) * 3]) > 12;
    let blocks = 0;
    for (let y = 0; y + 4 <= h; y += 2) for (let x = 0; x + 4 <= w; x += 2) { let n = 0; for (let k = 0; k < 16; k++) if (off(x + (k % 4), y + (k >> 2))) n++; if (n === 16) blocks++; }
    assert(blocks === 0, `plate ${p}: ${blocks} blocks changed`);
  }
  await js(SETS, (s) => assert(s === before, 'action sets: ' + s));
  assert(!readdirSync(await js('return Folder.temp.fsName;')).some((f) => /^chandelier-step.*\.aia$/.test(f)), 'no action file left');
} finally {
  await call('documents', { action: 'close', name: open, discard: true });
}
await done();
