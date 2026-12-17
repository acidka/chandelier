#!/usr/bin/env node
// Live checks for the issue #5 leftovers in 0.10: duplicate_items {to_document} (B11) and place {max_ppi} (B10).
// Needs a running Illustrator; works only in documents it creates, which it closes without saving.
//   npm run build && node test/live-010.mjs
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connect, assert } from './live-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { encodePng } = await import(pathToFileURL(join(ROOT, 'dist/image.js')).href);
const dir = mkdtempSync(join(tmpdir(), 'aia-live-010-'));
const png = (name, w, h, ppi) => {
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { const x = i % w, y = Math.floor(i / w); rgb[i * 3] = x * 255 / w; rgb[i * 3 + 1] = y * 255 / h; rgb[i * 3 + 2] = 160; }
  let b = encodePng({ w, h, rgb });
  if (ppi) { // a pHYs chunk after IHDR: the file states its resolution
    const d = Buffer.alloc(9); d.writeUInt32BE(Math.round(ppi / 0.0254), 0); d.writeUInt32BE(Math.round(ppi / 0.0254), 4); d[8] = 1;
    const body = Buffer.concat([Buffer.from('pHYs'), d]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(9); crc.writeUInt32BE(crc32(body));
    b = Buffer.concat([b.subarray(0, 33), len, body, crc, b.subarray(33)]);
  }
  const p = join(dir, name); writeFileSync(p, b); return p;
};
const BIG = png('big.png', 3000, 2000), DENSE = png('dense.png', 3000, 2000, 600);
const { call, done } = await connect('live-010');
const near = (a, b, d = 0.6) => Math.abs(a - b) <= d;
const SRC = 'live-010-src', DST = 'live-010-dst';

try {
  // B11: copy into another open document, same place on the artboard, swatches and styles along
  await call('documents', { action: 'new', width: 85, height: 55, units: 'mm', color: 'cmyk', title: SRC });
  await call('batch', { steps: [
    { tool: 'swatches', args: { action: 'add', name: 'L010 Navy', color: 'cmyk(100,85,30,25)' } },
    { tool: 'styles', args: { action: 'create', name: 'L010 Title', font: 'Arial Bold', size: 12, fill: 'swatch:L010 Navy' } },
    { tool: 'create_shape', args: { shape: 'rect', x: 10, y: 5, w: 30, h: 20, fill: 'swatch:L010 Navy', name: 'Badge' } },
    { tool: 'create_text', args: { text: 'Copied', x: 10, y: 35, paragraph_style: 'L010 Title', name: 'Label' } },
  ] });
  await call('documents', { action: 'new', width: 210, height: 297, units: 'mm', color: 'cmyk', artboards: 2, title: DST });
  await call('documents', { action: 'activate', name: SRC });
  await call('duplicate_items', { refs: ['name:Badge', 'name:Label'], to_document: DST, to_artboards: [1], layer: 'Copied' }, { check: (v) => {
    assert(v.document === DST && v.layer === 'Copied' && v.count === 2, JSON.stringify(v));
    const b = v.items.find((i) => i.name === 'Badge');
    assert(b.artboard === 1 && near(b.box[0], 10) && near(b.box[1], 5) && near(b.box[2], 30), 'same place on artboard 1: ' + JSON.stringify(b));
  } });
  await call('document_info', {}, { check: (v) => assert(v.name === SRC, 'the session stays in the source: ' + v.name) });
  await call('duplicate_items', { refs: 'name:Badge', to_document: SRC }, { expectError: true, check: (v) => assert(/leave it out/.test(v), v) });
  await call('duplicate_items', { refs: 'name:Badge', to_document: 'nope' }, { expectError: true, check: (v) => assert(v.code === 'E_NO_DOCUMENT' && v.ran === 'no', v) });
  await call('duplicate_items', { refs: 'name:Badge', to_document: DST, to_artboards: [5] }, { expectError: true, check: (v) => assert(/it has 2/.test(v), v) });
  await call('documents', { action: 'activate', name: DST });
  await call('swatches', { action: 'list' }, { check: (v) => assert(v.swatches.some((s) => s.name === 'L010 Navy'), 'swatch came along') });
  await call('styles', { action: 'list' }, { check: (v) => assert(v.paragraph.some((s) => s.name === 'L010 Title'), 'style came along') });

  // B10: max_ppi resamples a 3000 × 2000 px RGB PNG down to the placed size × 300 ppi
  await call('configure', { units: 'mm', artboard: 0 });
  await call('place', { path: BIG, x: 10, y: 10, w: 50, max_ppi: 300, name: 'Resampled' }, { check: (v) => {
    assert(v.resampled && v.resampled.to[0] === 591 && v.resampled.to[1] === 394 && v.resampled.ppi_before > 1500, JSON.stringify(v));
    assert(v.how === 'embedded' && near(v.box[2], 50) && Math.abs(v.ppi[0] - 300) < 3, JSON.stringify(v));
  } });
  // without w/h it keeps the size the original would have had (3000 px at the file's 600 ppi = 127 mm)
  await call('place', { path: DENSE, x: 10, y: 60, max_ppi: 200, name: 'Native' }, { check: (v) => assert(v.resampled && v.resampled.to[0] === 1000 && near(v.box[2], 127, 0.5) && Math.abs(v.ppi[0] - 200) < 2, JSON.stringify(v)) });
  await call('place', { path: BIG, x: 10, y: 10, w: 250, max_ppi: 300, name: 'Low' }, { check: (v, r) => assert(!v.resampled && /already \d+ ppi/.test(JSON.stringify(r.content)), JSON.stringify(r.content).slice(0, 300)) });
} finally {
  for (const n of [DST, SRC]) await call('documents', { action: 'close', name: n, discard: true });
  rmSync(dir, { recursive: true, force: true });
}
process.exit(await done() ? 1 : 0);
