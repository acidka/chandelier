#!/usr/bin/env node
// Live check: a text built line by line is noticed (create_text warning, preflight split_text) and edit_text {join} makes
// it one object without moving or restyling anything; tables, figures and separate labels are left alone.
// Needs a running Illustrator; works only in a document it creates.
//   npm run build && node test/live-one-text.mjs   (SHOW=1: before / after previews in the temp folder)
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, assert } from './live-lib.mjs';
import { decodePng } from '../dist/image.js';

const { client, call, done } = await connect('live-one-text');
const png = async (name) => { const r = await client.callTool({ name: 'preview', arguments: { max_px: 1200 } }); const b = Buffer.from(r.content.find((c) => c.type === 'image').data, 'base64'); if (process.env.SHOW) { const f = join(tmpdir(), `one-text-${name}.png`); writeFileSync(f, b); console.log('     ' + f); } return decodePng(b); };
const same = (a, b, what) => { let n = 0, box = [1e9, 1e9, 0, 0]; for (let i = 0; i < a.w * a.h; i++) if (Math.abs(a.rgb[i * 3] - b.rgb[i * 3]) > 90) { n++; const x = i % a.w, y = (i / a.w) | 0; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; } assert(n < 40, `${what}: ${n} px moved, in ${box}`); };
const all = (r) => JSON.stringify(r);
const one = (v, n) => v.items.length === n;
try {
  await call('documents', { action: 'new', width: 600, height: 420, units: 'pt', title: 'live-one-text' });
  await call('styles', { action: 'create', name: 'Body', font: 'Arial', size: 12, fill: 'cmyk(0,0,0,100)', space_after: 6 });

  // ── noticed when made: left lines; not noticed: labels far apart, a table, a calendar column ──
  let ids;
  await call('create_text', { paragraph_style: 'Body', items: ['We print on paper made', 'from recycled fibre, with', 'inks that wash out in', 'plain water.'].map((text, i) => ({ text, x: 20, y: 30 + i * 15, name: 'L' + i })) }, { check: (v, r) => { ids = v.items.map((o) => o.uuid); assert(/4 texts look like the lines of one text/.test(all(r)), all(r)); } });
  await call('edit_text', { refs: 'name:L1', ranges: [{ match: 'recycled', fill: 'cmyk(0,100,100,0)', font: 'Arial Bold' }] });
  await call('create_text', { font: 'Arial', size: 10, items: ['Kitchen', 'Bathroom', 'Garden'].map((text, i) => ({ text, x: 220, y: 30 + i * 30 })) }, { check: (v, r) => assert(!/one text/.test(all(r)), 'labels: ' + all(r)) });
  await call('create_text', { font: 'Arial', size: 9, grid: { x: 320, y: 30, cols: 4, dx: 60, dy: 13, cells: ['Item', 'Paper', 'Colour', 'Price', 'Card', 'Matt', 'Black', '12.50', 'Flyer', 'Gloss', 'White', '3.20'] } }, { check: (v, r) => assert(!/one text/.test(all(r)), 'table: ' + all(r)) });
  await call('create_text', { font: 'Arial', size: 9, items: ['1', '8', '15', '22'].map((text, i) => ({ text, x: 220, y: 140 + i * 13 })) }, { check: (v, r) => assert(!/one text/.test(all(r)), 'figures: ' + all(r)) });

  // ── made by a script: centred lines placed with computed x, right-aligned lines ──
  await call('run_script', { code: `var t=['Grand opening','of our new shop','on Saturday'],i,f;for(i=0;i<3;i++){f=AIA.text(t[i],{x:0,y:140+i*22,font:'Georgia',size:18,name:'C'+i});f.translate(AIA.P(110,0)[0]-(f.geometricBounds[0]+f.geometricBounds[2])/2,0);}
    var r=['12 Mill Lane','Lviv 79000','Ukraine'];for(i=0;i<3;i++)AIA.text(r[i],{x:560,y:140+i*14,font:'Arial',size:11,align:'right',name:'R'+i});return 1;` });
  await call('preflight', { ignore: ['live_text'] }, { check: (v) => {
    const s = v.checks.split_text;
    assert(s?.count === 3 && s.severity === 'warning', JSON.stringify(s));
    assert(s.items.map((i) => i.lines.length).sort().join() === '3,3,4' && s.items.some((i) => i.lines.join() === ids.join()), JSON.stringify(s));
  } });

  // ── joined: in place, styles kept ──
  const before = await png('before');
  await call('edit_text', { join: 'lines' }, { check: (v) => {
    assert(v.joined.length === 3 && one(v, 3), JSON.stringify(v));
    const l = v.joined.find((j) => j.uuid === ids[0]);
    assert(l?.lines === 4 && l.replaced.join() === ids.slice(1).join(), JSON.stringify(v.joined));
  } });
  same(before, await png('after'), 'join lines');
  await call('get_items', { refs: ['name:L0', 'name:C0', 'name:R0'] }, { check: (v) => {
    const [l, c, r] = v.items;
    assert(l.contents === 'We print on paper made\rfrom recycled fibre, with\rinks that wash out in\rplain water.', l.contents);
    assert(l.runs.some((x) => x.text === 'recycled' && /Bold/.test(x.font)), JSON.stringify(l.runs));
    assert(l.paragraph_style === 'Body' && c.align === 'center' && r.align === 'right', `${l.paragraph_style} ${c.align} ${r.align}`);
  } });
  await call('preflight', { ignore: ['live_text'] }, { check: (v) => assert(!v.checks.split_text, JSON.stringify(v.checks.split_text)) });
  await call('edit_text', { refs: 'name:L0', join: 'lines' }, { expectError: true });

  // ── "all": exactly these texts, uneven gaps, one of them two lines long ──
  await call('create_text', { font: 'Arial', size: 12, items: [{ text: 'Opening hours', x: 20, y: 260, size: 16, name: 'A0' }, { text: 'Monday to Friday\n9 to 18', x: 20, y: 285, leading: 14, name: 'A1' }, { text: 'Closed on Sunday', x: 20, y: 330, fill: 'cmyk(0,0,0,50)', stroke: 'cmyk(100,0,0,0)', stroke_width: 0.3, name: 'A2' }, { text: 'elsewhere', x: 300, y: 330, name: 'A3' }] });
  const b2 = await png('before-all');
  await call('edit_text', { refs: ['name:A0', 'name:A3'], join: 'all' }, { expectError: true });
  await call('edit_text', { refs: ['name:A0', 'name:A1', 'name:A2'], join: 'all' }, { check: (v) => assert(one(v, 1) && v.joined[0].lines === 4, JSON.stringify(v)) });
  same(b2, await png('after-all'), 'join all');
} finally {
  await call('documents', { action: 'close', name: 'live-one-text', discard: true });
}
await done();
