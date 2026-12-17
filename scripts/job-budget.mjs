#!/usr/bin/env node
// O4 (pre-1.0): what a typical job costs an agent — tokens and time — on a real Illustrator, next to the tool-list
// budget (unit test server) and the reply shapes (scripts/reply-size.mjs). The job is the first-run card
// (chandelier-mcp try) plus the reads, an edit, a look and a check an agent makes around it, in a scratch document it
// creates and closes. Tokens ≈ chars / 3.5 (as schema-size); an image ≈ width × height / 750 (Claude's estimate).
// Input over the job = every request re-sends the tool list and the replies so far.
//   node scripts/job-budget.mjs           print the numbers (npm run build first; Illustrator running)
//   node scripts/job-budget.mjs --check   exit 1 when a number is over bench/job-budget.json (the live workflow runs it)
//   node scripts/job-budget.mjs --json    machine-readable
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { connect, txt } = await import(pathToFileURL(join(ROOT, 'test', 'live-lib.mjs')).href);
const { SAMPLE_STEPS } = await import(pathToFileURL(join(ROOT, 'dist', 'try-cli.js')).href);
const BUDGET = JSON.parse(readFileSync(join(ROOT, 'bench', 'job-budget.json'), 'utf8'));
const tok = (chars) => chars / 3.5;
const TITLE = 'aia-job-budget';

export const JOB = [
  ['documents', { action: 'new', width: 85, height: 55, units: 'mm', color: 'cmyk', title: TITLE }],
  ['batch', { steps: SAMPLE_STEPS }],
  ['get_items', { refs: 'artboard:0' }],
  ['find_items', { type: 'text' }],
  ['document_info', {}],
  ['modify_items', { refs: 'name:Dot', fill: 'swatch:Chandelier Navy' }],
  ['preview', { max_px: 500 }],
  ['preflight', {}],
];

const { client } = await connect('job-budget', { env: { CHANDELIER_REPLY: 'brief' } }); // what agents get by default
const init = client.getInstructions?.() ?? '';
const list = JSON.stringify((await client.listTools()).tools).length + init.length;
const calls = [];
try {
  for (const [name, args] of JOB) {
    const t = performance.now();
    const r = await client.callTool({ name, arguments: args });
    const ms = performance.now() - t;
    if (r.isError) throw new Error(`${name}: ${txt(r).slice(0, 300)}`);
    const chars = r.content.reduce((n, c) => n + (c.type === 'text' ? c.text.length : 0), 0);
    const img = r.content.filter((c) => c.type === 'image').reduce((n, c) => {
      const b = Buffer.from(c.data, 'base64');
      return n + (b.readUInt32BE(16) * b.readUInt32BE(20)) / 750; // PNG IHDR width × height
    }, 0);
    calls.push({ name, ms, tokens: tok(chars) + img });
  }
} finally {
  const docs = JSON.parse(txt(await client.callTool({ name: 'documents', arguments: { action: 'list' } })));
  if (docs.some((d) => d.name === TITLE)) await client.callTool({ name: 'documents', arguments: { action: 'close', name: TITLE, discard: true } });
  await client.close();
}

const listTokens = tok(list);
const replyTokens = calls.reduce((n, c) => n + c.tokens, 0);
let input = 0, sofar = 0;
for (const c of calls) { input += listTokens + sofar; sofar += c.tokens; }
input += listTokens + sofar; // the agent's turn after the last reply
const m = {
  calls: calls.length,
  tool_list_tokens: Math.round(listTokens),
  reply_tokens: Math.round(replyTokens),
  job_input_tokens: Math.round(input),
  illustrator_ms: Math.round(calls.reduce((n, c) => n + c.ms, 0)),
  per_call: Object.fromEntries(calls.map((c) => [c.name, { ms: Math.round(c.ms), tokens: Math.round(c.tokens) }])),
};
if (process.argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
else {
  console.log(`typical job: ${m.calls} calls · tool list ≈${m.tool_list_tokens} tokens · replies ≈${m.reply_tokens} tokens · input over the job ≈${m.job_input_tokens} tokens · ${m.illustrator_ms} ms in calls`);
  for (const [n, c] of Object.entries(m.per_call)) console.log(`  ${n.padEnd(14)} ${String(c.ms).padStart(6)} ms  ${String(c.tokens).padStart(6)} tokens`);
}
if (process.argv.includes('--check')) {
  const over = ['reply_tokens', 'job_input_tokens', 'illustrator_ms'].filter((k) => m[k] > BUDGET[k]);
  for (const k of over) console.error(`over budget: ${k} ${m[k]} > ${BUDGET[k]} (bench/job-budget.json)`);
  process.exitCode = over.length ? 1 : 0;
}
