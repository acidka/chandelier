#!/usr/bin/env node
// Live check of relinking: modify_items {link: file | folder}, "file:" refs, broken links found again by name (C46).
// Needs a running Illustrator; works only in a document it creates (saved in a temp folder).
//   npm run build && node test/live-relink.mjs
import { mkdtempSync, mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, assert } from './live-lib.mjs';
import { encodePng } from '../dist/image.js';

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'aia-relink-')));
const png = (p, w, h) => { const f = join(dir, p); writeFileSync(f, encodePng({ w, h, rgb: new Uint8Array(w * h * 3).fill(120) })); return f; };
for (const d of ['old', 'new', 'new/deep', 'twice', 'twice/a', 'twice/b']) mkdirSync(join(dir, d));
const LOGO = png('old/logo & co.png', 300, 200), PIC = png('old/pic.png', 300, 200), KEEP = png('old/keep.png', 300, 300), NEXT = png('next.png', 600, 200);
png('twice/a/pic.png', 30, 20); png('twice/b/pic.png', 30, 20);
const { call, done } = await connect('live-relink');
const near = (a, b, d = 0.6) => a.every((x, i) => Math.abs(x - b[i]) <= d);
const DOC = join(dir, 'relink.ai');
let name = 'live-relink';
try {
  await call('documents', { action: 'new', width: 400, height: 400, units: 'pt', title: name });
  await call('batch', { steps: [
    { tool: 'place', args: { path: LOGO, x: 10, y: 10, w: 90, name: 'A' } },
    { tool: 'place', args: { path: PIC, x: 110, y: 10, w: 90, name: 'B' } },
    { tool: 'place', args: { path: KEEP, x: 210, y: 10, w: 90, name: 'K' } },
    { tool: 'place', args: { path: LOGO, x: 10, y: 200, w: 60, h: 60, fit: 'cover', name: 'Covered' } },
    { tool: 'create_shape', args: { x: 300, y: 300, w: 20, h: 20, name: 'Box' } },
    { tool: 'duplicate_items', args: { refs: 'name:B', dx: 0, dy: 100 } },
    { tool: 'arrange_items', args: { action: 'group', refs: ['name:A', 'name:K'], name: 'Pair' } },
  ] });
  // every placement of one file, wherever it is
  let uuids;
  await call('get_items', { refs: 'file:logo*' }, { check: (v) => { uuids = v.items.map((i) => i.uuid); assert(v.count === 2 && v.items.every((i) => /logo & co/.test(i.file)), JSON.stringify(v)); } });
  // another shape of file: fitted in the old box, centred
  await call('modify_items', { refs: 'name:B', link: NEXT }, { check: (v) => assert(v.count === 2, JSON.stringify(v)) });
  await call('get_items', { refs: 'file:next.png' }, { check: (v) => assert(v.count === 2 && v.items.some((i) => near(i.box, [110, 25, 90, 30])), JSON.stringify(v.items.map((i) => i.box))) });
  await call('modify_items', { refs: 'file:next.png', link: PIC });
  await call('modify_items', { refs: 'name:Box', link: PIC }, { expectError: true, check: (v) => assert(/linked images, not on a PathItem/.test(v), v) });
  await call('modify_items', { refs: 'name:B', link: join(dir, 'nope.png') }, { expectError: true, check: (v) => assert(v.code === 'E_NOT_FOUND' && v.ran === 'no', v) });
  await call('get_items', { refs: 'file:zzz*' }, { expectError: true, check: (v) => assert(v.code === 'E_REF_NOT_FOUND', v) });

  // move two files away while the document is closed: three kinds of placement lose their link
  await call('documents', { action: 'save', path: DOC }, { check: (v) => { name = v.name; } });
  await call('documents', { action: 'close', name });
  renameSync(LOGO, join(dir, 'new/deep/logo & co.png')); renameSync(PIC, join(dir, 'new/pic.png'));
  await call('documents', { action: 'open', path: DOC });
  let broken;
  await call('preflight', {}, { check: (v) => { broken = v.checks.broken_link.items.map((i) => i.uuid); assert(broken.length === 4, JSON.stringify(v.checks)); } });
  await call('get_items', { refs: 'file:logo*' }, { check: (v) => assert(v.count === 2 && v.items.every((i) => i.missing_link), 'broken links by their old name: ' + JSON.stringify(v)) });
  await call('modify_items', { refs: 'file:pic.png', link: join(dir, 'twice') }, { check: (v) => assert(v.not_linked?.length === 2 && /2 files of that name/.test(v.not_linked[0].why), JSON.stringify(v)) });
  await call('modify_items', { refs: broken, link: join(dir, 'new') }, { check: (v) => assert(v.count === 4 && !v.not_linked, JSON.stringify(v)) });
  await call('preflight', {}, { check: (v) => assert(!v.checks.broken_link, JSON.stringify(v.checks)) });
  await call('get_items', { refs: 'file:logo*' }, { check: (v) => assert(v.count === 2 && v.items.every((i) => /new.deep.logo/.test(i.file)) && v.items.some((i) => near(i.box, [10, 10, 90, 60])), JSON.stringify(v)) });
  await call('get_items', { refs: 'file:pic.png' }, { check: (v) => assert(v.count === 2 && v.items.every((i) => /new.pic/.test(i.file)), JSON.stringify(v)) });
} finally {
  await call('documents', { action: 'close', name, discard: true });
  rmSync(dir, { recursive: true, force: true });
}
process.exit(await done() ? 1 : 0);
