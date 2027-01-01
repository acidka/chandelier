#!/usr/bin/env node
// Captures the request/response examples of the API reference from a running Illustrator: starts the built server
// over stdio (as any MCP client would), works only in a scratch document it creates ("API examples") and closes it
// unsaved at the end. Writes docs/api/examples.json; then node scripts/api-docs.mjs renders the pages.
//   node scripts/api-examples.mjs            needs npm run build and Illustrator running
//   PANEL=0 node scripts/api-examples.mjs     skip the events examples (they need the Chandelier panel open)
// Long replies are shortened (arrays to 3 entries, strings to 400 chars, plain-text replies to 1 500) and local paths replaced, so the file stays
// small and shows no local paths.
import { writeFileSync, mkdtempSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'api', 'examples.json');
const TMP = realpathSync(mkdtempSync(join(tmpdir(), 'chandelier-api-')));
const SHOWN_TMP = '/tmp/chandelier-api';
// the system temp folder (the server keeps scene files there) in both spellings: /var/folders/… and /private/var/…
const SYS_TMP = [...new Set([realpathSync(tmpdir()), tmpdir()])];
const local = (s) => SYS_TMP.reduce((t, d) => t.split(d).join('/tmp'), s.split(TMP).join(SHOWN_TMP)).split(homedir()).join('~');
const DOC = 'API examples';

async function connect(env = {}) {
  const client = new Client({ name: 'api-examples', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(ROOT, 'dist/index.js')], env: { ...process.env, ...env }, stderr: 'ignore' }));
  return client;
}

/** Shorten a reply for the docs: valid JSON, arrays to 3 entries, long strings cut. */
function shorten(v, depth = 0, max = 400) {
  if (typeof v === 'string') {
    const s = local(v);
    return s.length > max ? s.slice(0, max) + `… [${s.length - max} more chars]` : s;
  }
  if (Array.isArray(v)) {
    // short lists of numbers (boxes, points, colours) stay whole
    if (v.length <= 8 && v.every((x) => typeof x === 'number')) return v;
    const out = v.slice(0, 3).map((x) => shorten(x, depth + 1));
    if (v.length > 3) out.push(`… ${v.length - 3} more`);
    return out;
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shorten(x, depth + 1)]));
  return v;
}
const anon = (v) => JSON.parse(local(JSON.stringify(v)));

const examples = [];
let client;
/** Call a tool, record it, return the parsed first text item (or the raw result). */
async function ex(tool, title, args, { note, keep = true, via } = {}) {
  const c = via ?? client;
  const r = await c.callTool({ name: tool, arguments: args }, undefined, { timeout: 600_000 });
  const content = r.content.map((x) => {
    if (x.type === 'image') return { type: 'image', mimeType: x.mimeType, kb: Math.round((x.data.length * 3) / 4 / 1024) };
    try { return { type: 'text', json: shorten(JSON.parse(x.text)) }; } catch { return { type: 'text', text: shorten(x.text, 0, 1500) }; }
  });
  if (keep) examples.push({ tool, title, ...(note ? { note } : {}), arguments: anon(args), ...(r.isError ? { isError: true } : {}), content });
  const first = r.content.find((x) => x.type === 'text');
  let data = null;
  try { data = first ? JSON.parse(first.text) : null; } catch { data = first?.text ?? null; }
  if (r.isError && keep === true && !title.startsWith('Error')) throw new Error(`${tool} failed: ${first?.text}`);
  return data;
}
const uuid = (d, i = 0) => d.items[i].uuid;

try {
  client = await connect();
  await ex('status', 'Illustrator and server state', {});
  await ex('status', 'A section of the Illustrator skill (no Illustrator needed)', { guide: 'print' });
  await ex('status', 'What this Illustrator and platform offer', { capabilities: true });
  await ex('configure', 'Session settings', { units: 'pt', reply: 'brief' });

  await ex('documents', 'A new document with two artboards and a bleed', { action: 'new', title: DOC, width: 400, height: 300, units: 'pt', artboards: 2, spacing: 40, bleed: 9, artboard_names: ['Front', 'Back'] });
  await ex('documents', 'Open documents', { action: 'list' });

  await ex('swatches', 'Add a global swatch', { action: 'add', name: 'Brand', color: 'cmyk(100,60,0,10)' });
  await ex('swatches', 'A gradient swatch', { action: 'add', kind: 'gradient', name: 'Sky', type: 'linear', stops: [{ color: 'swatch:Brand', at: 0 }, { color: '#ffffff', at: 100 }] });
  await ex('swatches', 'List the global swatches', { action: 'list', kind: 'global' });
  await ex('styles', 'Create a paragraph style', { action: 'create', name: 'Headline', font: 'Arial Bold', size: 24, fill: 'swatch:Brand' });
  await ex('styles', 'List paragraph styles', { action: 'list' });

  const card = await ex('create_shape', 'A filled rectangle', { shape: 'rect', x: 20, y: 20, w: 160, h: 100, fill: 'swatch:Brand', stroke: 'none', name: 'Card' });
  const many = await ex('create_shape', 'Several shapes in one call (items)', { stroke: 'none', items: [{ shape: 'ellipse', x: 200, y: 20, w: 60, h: 60, fill: '#d9822b', name: 'Dot A' }, { shape: 'ellipse', x: 230, y: 20, w: 60, h: 60, fill: '#d9822b', name: 'Dot B' }, { shape: 'star', x: 310, y: 20, w: 70, h: 70, points: 5, inner: 0.45, fill: 'gradient:Sky@90', name: 'Star' }] });
  await ex('create_shape', 'A dashed line', { shape: 'line', x1: 20, y1: 140, x2: 380, y2: 140, stroke: 'gray(60)', stroke_width: 1, dash: [4, 2] });
  const wave = await ex('create_path', 'An open path from points with Bézier handles', { points: [[20, 200], { a: [120, 170], in: [80, 170], out: [160, 170] }, [220, 200]], stroke: '#d9822b', stroke_width: 3, name: 'Wave' });
  await ex('create_path', 'A compound path from SVG path data', { d: 'M0 0 H40 V40 H0 Z M10 10 V30 H30 V10 Z', x: 240, y: 160, fill: 'swatch:Brand', name: 'Frame' });
  const title = await ex('create_text', 'Point text with a paragraph style', { text: 'Hello, Illustrator', x: 20, y: 260, paragraph_style: 'Headline', name: 'Title' });
  await ex('create_text', 'Area text', { kind: 'area', text: 'Area text wraps inside its frame and reports overset text when it does not fit.', x: 240, y: 210, w: 140, h: 60, font: 'Arial', size: 10 });
  await ex('create_text', 'A small table with grid', { font: 'Arial', size: 9, grid: { x: 20, y: 40, cols: 3, dx: 50, dy: 14, cells: ['Mo', 'Tu', 'We', '1', '2', '3'] }, layer: 'Table' }, { note: 'Put on the second artboard with batch, or move it later; here it lands on the reference artboard.' });
  await ex('create_text', 'A price list: tab stops with a leader', { text: 'Tea\t2.50\nCoffee\t12.00', x: 500, y: 20, w: 150, h: 40, font: 'Arial', size: 10, tabs: [{ at: 120, align: 'decimal', leader: '.' }], name: 'Prices' });
  await ex('create_text', 'Text that runs on into a second column', { text: 'Area text fills the first frame, then goes on in the next one, in reading order.', x: 500, y: 80, w: 80, h: 30, font: 'Arial', size: 10, flow: [[590, 80, 80, 30]], name: 'Story' });
  await ex('delete_items', 'Clean up', { refs: ['name:Prices', 'name:Story*'] }, { keep: false });
  await ex('create_text', 'Lines set one by one (what not to do)', { font: 'Arial', size: 10, items: [{ text: 'Printed on paper', x: 500, y: 130, name: 'Line 1' }, { text: 'made from fibre', x: 500, y: 143, name: 'Line 2' }] }, { note: 'The warning names the fix.' });
  await ex('edit_text', 'Make stacked lines one text', { refs: 'name:Line *', join: 'lines' });
  await ex('delete_items', 'Clean up', { refs: 'name:Line 1' }, { keep: false });
  await ex('edit_text', 'Colour one word', { refs: uuid(title), ranges: [{ match: 'Illustrator', fill: '#d9822b' }] });
  await ex('edit_text', 'Find and replace in the whole document', { replace: { find: 'Hello', with: 'Hi' } });
  await ex('edit_text', 'Shrink a headline to fit a width (horizontal scale first, then size)', { refs: uuid(title), max_width: 120 });

  await ex('find_items', 'Find text frames', { type: 'text', fields: ['uuid', 'name', 'text', 'font', 'size'] });
  await ex('find_items', 'Count items by type', { count_only: true });
  await ex('find_items', 'Stroked shapes without a fill', { type: 'path', stroked: true, filled: false, fields: ['uuid', 'name', 'stroke', 'sw'] });
  await ex('get_items', 'Detail of a path, with points', { refs: uuid(wave), points: true });
  await ex('get_items', 'Chosen fields of several items', { refs: [uuid(card), uuid(title)], fields: ['uuid', 'type', 'name', 'box', 'fill', 'contents'] });
  await ex('get_tree', 'Outline of the document', { depth: 2, limit: 5 });
  await ex('document_info', 'Summary of the active document', {});
  await ex('document_info', 'With artboards and swatches', { fields: ['artboards', 'swatches'] });
  await ex('selection', 'Select items', { action: 'set', refs: [uuid(many, 0), uuid(many, 1)] });
  await ex('selection', 'Read the selection', {});

  await ex('modify_items', 'Change appearance of several items', { refs: [uuid(many, 0), uuid(many, 1)], opacity: 80, blend: 'multiply' });
  await ex('modify_items', 'Resize from the centre', { refs: uuid(card), w: 180, anchor: 'center', bounds: 'geometric' });
  await ex('transform_items', 'Rotate an item', { refs: uuid(many, 2), rotate: 15 });
  await ex('transform_items', 'Step and repeat', { refs: 'name:Dot A', dx: 0, dy: 18, scale: 50, copies: 2 });
  await ex('duplicate_items', 'Copy to another artboard at the same position', { refs: uuid(card), to_artboards: [1], name_suffix: '-{artboard}' });
  await ex('align_items', 'Centre on the artboard', { refs: uuid(title), horizontal: 'center', to: 'artboard' });
  await ex('arrange_items', 'Group items', { action: 'group', refs: ['name:Dot A', 'name:Dot B'], name: 'Dots' });
  await ex('arrange_items', 'Send to back', { action: 'back', refs: uuid(card) });
  await ex('arrange_items', 'Ungroup', { action: 'ungroup', refs: 'name:Dots' });
  await ex('path_ops', 'Unite two shapes', { op: 'unite', refs: ['name:Dot A', 'name:Dot B'], name: 'Blob' });
  await ex('create_shape', 'Two shapes to blend', { stroke: 'none', items: [{ x: 500, y: 300, w: 20, h: 20, fill: '#d9822b', name: 'Blend A' }, { x: 600, y: 300, w: 20, h: 20, fill: '#1e2a44', opacity: 50, name: 'Blend B' }] }, { keep: false });
  await ex('path_ops', 'Flatten transparency (the transparent item and what lies below it)', { op: 'flatten', refs: ['name:Blend A', 'name:Blend B'], name: 'Flat' });
  await ex('path_ops', 'Fewer anchor points on a path', { op: 'simplify', refs: 'name:Blob', precision: 60 });
  await ex('delete_items', 'Clean up', { refs: 'name:Flat' }, { keep: false });
  await ex('path_ops', 'Offset a path outwards', { op: 'offset', refs: 'name:Frame', distance: 4, joins: 'round', keep_original: true });
  await ex('path_ops', 'A cut contour: unite, offset, a stroke without fill', { op: 'contour', refs: 'name:Blob', distance: 3, stroke_width: 0.5, keep_original: true, name: 'Cut line' });
  await ex('effects', 'A drop shadow', { refs: 'name:Card', add: [{ type: 'drop_shadow', x: 3, y: 3, blur: 4, color: '#000000', opacity: 40 }] });
  await ex('create_shape', 'Two shapes for effects', { fill: 'cmyk(100,70,0,0)', stroke: 'none', items: [{ x: 100, y: 100, w: 100, h: 50, name: 'Photo' }, { x: 250, y: 100, w: 100, h: 50, name: 'Banner' }] }, { keep: false });
  await ex('effects', 'Warp: bend an item into an arc', { refs: 'name:Banner', add: [{ type: 'warp', style: 'arc', bend: 30 }] });
  await ex('effects', 'Fade an item out to the right (opacity mask)', { refs: 'name:Photo', add: [{ type: 'fade', to: 'right' }] });

  await ex('layers', 'Add a non-printing layer', { action: 'add', name: 'Notes', printable: false, position: 'top' });
  await ex('layers', 'List layers', { action: 'list' });
  await ex('artboards', 'List artboards', { action: 'list' });
  await ex('artboards', 'Add an artboard', { action: 'add', w: 200, h: 200, name: 'Extra' });
  await ex('artboards', 'Crop marks around an artboard', { action: 'crop_marks', index: 0 });
  await ex('symbols', 'Make a symbol from an item', { action: 'create', refs: 'name:Star', name: 'Star symbol' });
  await ex('symbols', 'Place an instance', { action: 'place', name: 'Star symbol', x: 20, y: 20, w: 40, h: 40 });
  await ex('symbols', 'List symbols', { action: 'list' });
  await ex('place', 'Import SVG markup as editable art', { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#2a9d8f"/></svg>', x: 330, y: 230, name: 'Badge' });
  await ex('fonts', 'Search installed fonts', { query: 'Arial', limit: 3 });
  await ex('fonts', 'Which font a fuzzy name picks', { resolve: 'Arial Bold' });
  await ex('menu_command', 'Run a menu command', { command: 'deselectall' });
  await ex('history', 'Undo the last call', { action: 'undo' });
  await ex('history', 'Redo it', { action: 'redo' });

  await ex('run_script', 'ExtendScript code with a return value', { code: 'var d = app.activeDocument; return {artboards: d.artboards.length, items: d.pageItems.length};' });
  await ex('run_script', 'check_doc: what the script changed, in item counts', { check_doc: true, code: 'AIA.rect(360, 20, 10, 10, {fill: "gray(30)", name: "Counted"}); return 1;' });
  await ex('run_script', 'Helpers: AIA.* in a script', { code: 'AIA.fresh("Scripted"); var t = AIA.text("By script", {x: 20, y: 290, size: 9, color: "gray(70)"}); return t;' });
  await ex('run_script', 'The built-in recipes', { recipe: 'list' });
  await ex('batch', 'Several steps in one call, with an @n ref', { steps: [{ tool: 'create_shape', args: { shape: 'rect', x: 20, y: 20, w: 80, h: 40, fill: '#e9c46a', name: 'Note box' }, artboard: 1 }, { tool: 'create_text', args: { text: 'On the back', x: 26, y: 44, font: 'Arial', size: 10 }, artboard: 1 }, { tool: 'arrange_items', args: { action: 'group', refs: ['@0', '@1'], name: 'Note' } }] });
  await ex('batch', 'Only failures in the reply', { results: 'errors', steps: [{ tool: 'selection', args: { action: 'clear' } }, { tool: 'modify_items', args: { refs: 'name:Note', opacity: 90 } }] });
  await ex('batch', 'A guard on the document, step timings, a key (runs once)', { expect_doc: { name: 'API examples' }, timings: true, key: `api-examples-${Date.now()}`, steps: [{ tool: 'run_script', args: { code: 'return app.activeDocument.name === "API examples" ? {ok: true} : {ok: false, error: "wrong document"};' } }, { tool: 'modify_items', args: { refs: 'name:Note', opacity: 100 } }] });
  await ex('batch', 'Error: expect_doc refuses another document (no step runs)', { expect_doc: { name: 'Poster.ai' }, steps: [{ tool: 'selection', args: { action: 'clear' } }] });
  const keyed = await ex('run_script', 'A key: the call is logged and runs once', { code: 'return 1;', key: `api-examples-run-${Date.now()}` });
  if (keyed?.call) await ex('status', 'Did a call finish? (its id from a reply)', { call: keyed.call });

  await ex('preview', 'Render an artboard', { artboard: 0, max_px: 400 });
  await ex('preview', 'Render an artboard with preflight and document info', { artboard: 1, max_px: 300, preflight: true, info: true });
  const png = join(TMP, 'front.png');
  await ex('export', 'Export an artboard as PNG', { format: 'png', path: png, artboards: [0], scale: 1 });
  await ex('export', 'Export a print PDF with bleed', { format: 'pdf', path: join(TMP, 'print.pdf'), artboards: 'all', bleed: 'document' });
  await ex('place', 'Place an image as a link', { path: png, x: 20, y: 20, w: 60, name: 'Front' }, { keep: false });
  await ex('modify_items', 'Relink: find the images again in another folder', { refs: 'file:front*', link: TMP });
  await ex('delete_items', 'Clean up', { refs: 'name:Front' }, { keep: false });
  await ex('preview', 'Look at an image file (no document needed)', { image: png, grid: 100, sample: [[100, 70]], max_px: 300 });
  await ex('preflight', 'Print checks', { max_items: 3 });

  await ex('create_text', 'A data-merge template', { text: 'Dear {{name}}', x: 20, y: 160, font: 'Arial', size: 14, name: 'Greeting' }, { keep: false });
  await ex('data_merge', 'Check fields against data (dry run)', { refs: 'name:Greeting', rows: [{ name: 'Ada' }, { name: 'Grace' }], dry_run: true });
  await ex('data_merge', 'One artboard per row', { refs: 'name:Greeting', rows: [{ name: 'Ada' }, { name: 'Grace' }], mode: 'artboards', name: 'Letter {n}' });

  const sc = await ex('scene', 'Analyze an image into regions', { action: 'analyze', image: png, colors: 4, overlay: false });
  // analyze replies with a text summary (not JSON); its first line names the scene id
  const id = typeof sc === 'string' ? sc.match(/\b(s\d+)\b/)?.[1] : sc?.id;
  if (!id) throw new Error('no scene id in: ' + String(sc).slice(0, 300));
  await ex('scene', 'Build the scene on an artboard', { action: 'build', id, artboard: 2, layer: 'Scene' });

  await ex('delete_items', 'Delete items', { refs: ['name:Badge', 'name:Blob'] });
  await ex('get_items', 'Error: a ref that finds nothing', { refs: '999999' });
  await ex('transform_items', 'Error: an unknown argument', { refs: uuid(card), move: [10, 0] });
  await ex('create_shape', 'Error: an argument the schema refuses', { shape: 'hexagon', x: 0, y: 0, w: 10, h: 10 });

  await ex('documents', 'Save the working file', { action: 'save_as', path: join(TMP, 'package-me.ai') }, { keep: false });
  await ex('documents', 'A package for the printer', { action: 'package', path: join(TMP, 'For printer') });
  await ex('documents', 'Save as .ai, export a PDF and close, in one call', { action: 'save_as', path: join(TMP, 'api-examples.ai'), export: [{ format: 'pdf', path: join(TMP, 'api-examples.pdf') }], close: true });

  if (process.env.PANEL !== '0') {
    const panel = await connect({ CHANDELIER_TRANSPORT: 'panel' });
    try {
      await ex('events', 'Read the latest events and the current state (no wait)', { types: ['selection', 'document'] }, { via: panel });
      await ex('events', 'Wait up to 2 s for a message (nothing arrives: an empty list)', { types: ['message'], wait: 2 }, { via: panel, note: 'A bridge loops this with wait: 300; see [Writing your own panel bridge](../panel-bridge.md).' });
    } finally { await panel.close(); }
  }

  const ver = await ex('status', 'version', {}, { keep: false });
  const captured = `${new Date().toISOString().slice(0, 10)} with Illustrator ${ver.version} (${process.platform}), Node ${process.versions.node}, chandelier-mcp ${ver.server}`;
  writeFileSync(OUT, JSON.stringify({ captured, examples }, null, 2) + '\n');
  console.log(`${examples.length} examples → docs/api/examples.json (${captured})`);
} catch (e) {
  console.error(e.message);
  // close the scratch document unsaved if a step failed before the save
  try { await client.callTool({ name: 'documents', arguments: { action: 'close', name: DOC, discard: true } }); } catch { /* not open */ }
  process.exitCode = 1;
} finally {
  await client?.close();
  rmSync(TMP, { recursive: true, force: true });
}
