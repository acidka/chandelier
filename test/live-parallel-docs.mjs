#!/usr/bin/env node
// Two documents built at the same time from one server (`doc` on every call, src/tools/doc.ts): calls sent together,
// each must land in its own document; save + export of one while the other is being drawn. Works only in the two
// scratch documents it creates and closes; files go to a temp folder.
//   npm run build && node test/live-parallel-docs.mjs   (needs a running Illustrator)
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, txt } from './live-lib.mjs';

const dir = mkdtempSync(join(tmpdir(), 'aia-live-par-'));
const { client, call, done } = await connect('live-parallel-docs');
const names = ['live-par-a', 'live-par-b'], N = 15;
for (const title of names) await call('documents', { action: 'new', width: 200, height: 200, units: 'pt', title });
// past the guard: its own status call between two parallel calls would check a front document that keeps changing;
// every call here names one of the two scratch documents
const at = (tool, args) => client.callToolUnguarded({ name: tool, arguments: args });
const bad = [];
const job = async (doc, k) => {
  for (let i = 0; i < N; i++) {
    const r = await at('create_shape', { doc, shape: 'rect', x: 5 + i, y: 5 + i, w: 10, h: 10, fill: k ? '#0000cc' : '#cc0000', name: `${doc} ${i}` });
    if (r.isError || /went back/.test(txt(r))) bad.push(txt(r));
  }
  const s = await at('documents', { doc, action: 'save', path: join(dir, `${doc}.ai`), export: [{ format: 'png', path: join(dir, `${doc}.png`) }] });
  if (s.isError) bad.push(txt(s));
};
const t = performance.now();
await Promise.all(names.map(job));
const ms = performance.now() - t;
const ok = (c, what) => { if (!c) process.exitCode = 1; console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); };
ok(!bad.length, `parallel calls: ${bad.length} failed ${bad.slice(0, 3).join(' | ')}`);
for (const doc of names) {
  const other = names.find((n) => n !== doc), file = join(dir, `${doc}.ai`);
  const own = JSON.parse((await at('find_items', { doc: file, name: `${doc} *` })).content[0].text), stray = JSON.parse((await at('find_items', { doc: file, name: `${other} *` })).content[0].text);
  ok(own.total === N && stray.total === 0, `${doc}: ${own.total} of its own, ${stray.total} of the other`);
  ok(existsSync(file) && existsSync(join(dir, `${doc}.png`)), `${doc}: saved and exported`);
}
// field test 2026-12-31: the session's own document saved by a call with doc is renamed, not closed
const next = await at('find_items', { count_only: true });
ok(!next.isError && !/is closed/.test(txt(next)), 'no false "closed" warning after a save with doc: ' + txt(next));
// a text's first and last characters give one preflight finding, not two
const one = join(dir, `${names[0]}.ai`);
await at('create_text', { doc: one, text: 'Overprint', x: 60, y: 60, size: 9, fill: 'cmyk(0,0,0,100)', name: 'op text' });
await at('modify_items', { doc: one, refs: 'name:op text', overprint: 'fill' });
const op = JSON.parse((await at('preflight', { doc: one })).content[0].text).checks?.overprint;
ok(op?.count === 1, 'one overprint finding for one text: ' + JSON.stringify(op));
const gone = await at('create_shape', { doc: 'live-par-none', shape: 'rect', x: 0, y: 0, w: 5, h: 5 });
ok(gone.isError && /E_NO_DOCUMENT/.test(txt(gone)), 'a document that is not open is refused: ' + txt(gone));
for (const doc of names) { const r = await at('documents', { doc: join(dir, `${doc}.ai`), action: 'close', discard: true }); ok(!r.isError, 'closed ' + txt(r)); }
if (process.env.SHOW) console.log(`${2 * N} shapes + 2 saves + 2 exports in two documents: ${ms.toFixed(0)} ms · ${dir}`);
process.exit((await done()) || process.exitCode ? 1 : 0);
