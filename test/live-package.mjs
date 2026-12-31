#!/usr/bin/env node
// Live check of documents {action: "package"}: the copy opens with every link in its own Links folder, locks and
// positions kept; the original stays open, active and unchanged on disk.
// Needs a running Illustrator; works only in documents it creates in a temp folder.
//   npm run build && node test/live-package.mjs
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, assert } from './live-lib.mjs';
import { encodePng } from '../dist/image.js';

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'aia-package-')));
const png = (p, w, h, v) => { const f = join(dir, p); writeFileSync(f, encodePng({ w, h, rgb: new Uint8Array(w * h * 3).fill(v) })); return f; };
mkdirSync(join(dir, 'x')); mkdirSync(join(dir, 'y'));
const A = png('x/pic.png', 300, 200, 90), B = png('y/pic.png', 300, 300, 160), GONE = png('gone.png', 100, 100, 200);
const SRC = join(dir, 'job.ai'), OUT = join(dir, 'For printer');
const sha = (f) => createHash('sha1').update(readFileSync(f)).digest('hex');
const { call, done } = await connect('live-package');
let open = 'live-package';
try {
  await call('documents', { action: 'new', width: 200, height: 200, units: 'mm', bleed: 3, title: open });
  await call('batch', { steps: [
    { tool: 'place', args: { path: A, x: 10, y: 10, w: 40, name: 'A', layer: 'Locked' } },
    { tool: 'place', args: { path: A, x: 60, y: 10, w: 40, name: 'A2' } },
    { tool: 'place', args: { path: B, x: 110, y: 10, w: 40, name: 'B', layer: 'Hidden' } },
    { tool: 'place', args: { path: GONE, x: 10, y: 100, w: 20, name: 'Gone' } },
    { tool: 'create_text', args: { text: 'Package', x: 10, y: 150, font: 'Arial Bold', size: 20 } },
    { tool: 'transform_items', args: { refs: 'name:A2', rotate: 30 } },
    { tool: 'layers', args: { action: 'update', name: 'Locked', locked: true } },
    { tool: 'layers', args: { action: 'update', name: 'Hidden', visible: false } },
  ] });
  await call('documents', { action: 'package', path: OUT }, { expectError: true, check: (v) => assert(/saved as \.ai/.test(v), v) });
  await call('documents', { action: 'save', path: SRC }, { check: (v) => { open = v.name; } });
  await call('documents', { action: 'close', name: open });
  renameSync(GONE, GONE + '.away');
  await call('documents', { action: 'open', path: SRC });
  await call('documents', { action: 'save' });
  const before = sha(SRC);
  let boxes;
  await call('find_items', { type: 'placed', fields: ['name', 'box'] }, { check: (v) => { boxes = JSON.stringify(v.items.map((i) => [i.name, i.box])); } });
  await call('documents', { action: 'package', path: OUT }, { check: (v) => {
    assert(v.links.map((l) => l.file).sort().join() === 'Links/pic-2.png,Links/pic.png', JSON.stringify(v.links));
    assert(v.missing.length === 1 && /gone\.png$/.test(v.missing[0].file), JSON.stringify(v.missing));
    assert(v.fonts.some((f) => /Arial-BoldMT/.test(f)), 'fonts: ' + v.fonts);
  } });
  assert(sha(SRC) === before, 'the original file changed');
  if (process.env.SHOW) console.log(readFileSync(join(OUT, 'Report.txt'), 'utf8'));
  await call('documents', { action: 'list' }, { check: (v) => assert(v.length === 1 && v[0].path === SRC && v[0].saved, JSON.stringify(v)) });
  await call('documents', { action: 'package', path: OUT }, { expectError: true, check: (v) => assert(v.code === 'E_ARGS' && /new or empty/.test(v), v) });
  await call('documents', { action: 'close', name: open });
  // the package alone: the originals out of reach
  renameSync(join(dir, 'x'), join(dir, 'x-away')); renameSync(join(dir, 'y'), join(dir, 'y-away'));
  await call('documents', { action: 'open', path: join(OUT, 'job.ai') });
  await call('run_script', { code: 'var o=[],d=app.activeDocument;for(var i=0;i<d.placedItems.length;i++){var p=d.placedItems[i],f=null;try{f=p.file.fsName}catch(e){}o.push([p.name,f,p.layer.locked,p.layer.visible]);}return o;' }, { check: (v) => {
    const by = Object.fromEntries(v.result.map((r) => [r[0], r]));
    assert(by.A[1] === join(OUT, 'Links/pic.png') || by.A[1] === join(OUT, 'Links/pic-2.png'), JSON.stringify(v.result));
    assert(by.A[1] === by.A2[1] && by.B[1] !== by.A[1] && by.B[1].startsWith(join(OUT, 'Links')), JSON.stringify(v.result));
    assert(by.Gone[1] === null && by.A[2] === true && by.B[3] === false, 'locks kept: ' + JSON.stringify(v.result));
  } });
  await call('find_items', { type: 'placed', fields: ['name', 'box'] }, { check: (v) => assert(JSON.stringify(v.items.map((i) => [i.name, i.box])) === boxes, 'boxes moved: ' + JSON.stringify(v.items) + ' was ' + boxes) });
} finally {
  await call('documents', { action: 'close', discard: true });
  rmSync(dir, { recursive: true, force: true });
}
process.exit(await done() ? 1 : 0);
