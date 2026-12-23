#!/usr/bin/env node
// Live check of tab stops (create_text, edit_text, styles: tabs) and threaded area text (flow) (quirk C47).
// Needs a running Illustrator; works only in a document it creates. SHOW=1 writes the preview next to the system temp.
//   npm run build && node test/live-tabs-threads.mjs
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, assert } from './live-lib.mjs';

const { call, done } = await connect('live-tabs-threads');
const js = (code, check) => call('run_script', { code }, { check: (v) => check(v.result) });
const stops = (n) => `var p=AIA.refs("name:${n}")[0].paragraphs,o=[];for(var i=0;i<p.length;i++){var t=p[i].paragraphAttributes.tabStops,r=[];for(var j=0;j<t.length;j++)r.push([Math.round(t[j].position),String(t[j].alignment).replace("TabStopAlignment.",""),t[j].leader]);o.push(r);}return o;`;
const LONG = Array.from({ length: 80 }, (_, i) => 'word' + (i + 1)).join(' ');
try {
  await call('documents', { action: 'new', width: 400, height: 300, units: 'pt', artboards: 2, title: 'live-tabs-threads' });
  const tabs = [{ at: 120, align: 'right' }, { at: 200, align: 'decimal', leader: '.' }];
  await call('create_text', { text: 'Tea\tcup\t12.50\nCoffee\tmug\t3.5', x: 20, y: 20, w: 240, h: 50, size: 12, font: 'Arial', tabs, name: 'Prices' });
  await js(stops('Prices'), (r) => assert(JSON.stringify(r) === JSON.stringify(Array(2).fill([[120, 'Right', ''], [200, 'Decimal', '.']])), JSON.stringify(r)));
  await call('edit_text', { refs: 'name:Prices', ranges: [{ match: 'Coffee', tabs: [{ at: 90 }] }] });
  await js(stops('Prices'), (r) => assert(r[0].length === 2 && r[1].length === 1 && r[1][0][1] === 'Left', 'one paragraph only: ' + JSON.stringify(r)));
  await call('styles', { action: 'create', name: 'Menu', font: 'Arial', size: 10, tabs: [{ at: 150, align: 'right', leader: '. ' }] });
  await call('edit_text', { refs: 'name:Prices', paragraph_style: 'Menu' });
  await js(stops('Prices'), (r) => assert(r.every((p) => p.length === 1 && p[0][0] === 150), 'from the style: ' + JSON.stringify(r)));
  for (const [t, re] of [[[], /at least one/], [[{ at: 5, algn: 'left' }], /unknown field/], [[{ at: 9 }, { at: 5 }], /rising order/], [[{ at: 5, align: 'middle' }], /align must be/]])
    await call('edit_text', { refs: 'name:Prices', tabs: t }, { expectError: true, check: (v) => assert(re.test(v), v) });

  // flow: columns, then the second page
  let ids;
  await call('create_text', { text: LONG, x: 20, y: 100, w: 100, h: 60, size: 12, font: 'Arial', name: 'Story', flow: [[140, 100, 100, 60], [260, 100, 100, 60]] }, { check: (v) => {
    ids = v.items.map((i) => i.uuid);
    assert(v.count === 3 && v.items.map((i) => i.name).join() === 'Story,Story-2,Story-3', JSON.stringify(v.items));
    assert(v.overset?.length === 1 && v.overset[0] === ids[2], 'only the last frame is overset: ' + v.overset);
  } });
  await call('edit_text', { refs: ids[0], flow: [[0, 0, 50, 50]] }, { expectError: true, check: (v) => assert(/already runs on/.test(v) && v.includes(ids[2]), v) });
  await call('edit_text', { refs: ids[2], flow: [{ artboard: 1, x: 20, y: 20, w: 300, h: 200 }] }, { check: (v) => assert(v.count === 2 && !v.overset && v.items[1].name === 'Story-4', JSON.stringify(v)) });
  await js('var s=AIA.refs("name:Story")[0].story,o=[],F=s.textFrames;for(var i=0;i<F.length;i++)o.push([F[i].contents,AIA.at(1,function(){return AIA.rectOf(F[i],"geometric")})]);return o;', (r) => {
    assert(r.length === 4 && r.map((x) => x[0]).join('').replace(/\s+/g, ' ').trim() === LONG, 'the text runs through in order: ' + JSON.stringify(r).slice(0, 300));
    assert(Math.abs(r[3][1][0] - 20) < 1 && Math.abs(r[3][1][1] - 20) < 1, 'on artboard 1: ' + r[3][1]);
  });
  await call('preflight', {}, { check: (v) => assert(!v.checks.overset_text, 'no overset left') });
  // quirk C47: reading the 2nd and later frames of a thread failed in these four
  await call('get_items', { refs: ids[1] }, { check: (v) => assert(v.items[0].contents?.startsWith('word9 '), JSON.stringify(v)) });
  await call('find_items', { type: 'text', font: 'Arial', name: 'Story*' }, { check: (v) => assert(v.total === 4, 'found ' + v.total) });
  await call('swatches', { action: 'recolor', map: { 'cmyk(0,0,0,100)': 'cmyk(100,0,0,0)' } });
  await js('var c=AIA.refs("name:Story-2")[0].characters;return AIA.colorStr(c[c.length-1].characterAttributes.fillColor);', (r) => assert(r === 'cmyk(100,0,0,0)', 'recoloured: ' + r));
  await call('edit_text', { refs: ids[1], replace: { find: 'word10', with: 'WORD10' }, ranges: [{ match: 'WORD10', size: 13 }] }, { check: (v) => assert(v.edits === 2, JSON.stringify(v)) });
  const img = await call('preview', { artboard: 0, max_px: 900 });
  if (process.env.SHOW) { const f = join(tmpdir(), 'live-tabs-threads.png'); writeFileSync(f, Buffer.from(img.content.find((c) => c.type === 'image').data, 'base64')); console.log(f); }
  // contents of a threaded frame is the whole story's
  await call('edit_text', { refs: ids[1], contents: 'Short' });
  await js('return AIA.refs("name:Story")[0].story.textRange.contents;', (r) => assert(r === 'Short', 'whole story replaced: ' + r));
  // all or nothing: a bad flow or a bad later item leaves no frames
  await call('create_text', { items: [{ text: LONG, x: 0, y: 0, w: 50, h: 20, name: 'Bad', flow: [[60, 0, 50, 20]] }, { text: LONG, x: 0, y: 0, w: 50, h: 20, name: 'Bad', flow: [[60, 0, 50]] }] }, { expectError: true, check: (v) => assert(/item 1: flow: each frame/.test(v), v) });
  await call('create_text', { text: 'x', x: 0, y: 20, name: 'Bad', flow: [[60, 0, 50, 20]] }, { expectError: true, check: (v) => assert(/needs area text/.test(v), v) });
  await call('find_items', { name: 'Bad*' }, { check: (v) => assert(v.total === 0, 'left behind: ' + JSON.stringify(v)) });
} finally {
  await call('documents', { action: 'close', name: 'live-tabs-threads', discard: true });
}
process.exit(await done() ? 1 : 0);
