// F3 (pre-1.0): `chandelier-mcp run job.json` — run a job without an MCP client, for print shops, CI and cron. The job
// file holds batch arguments ({steps, expect_doc?, key?, files?, out_dir?, export?, …}), a bare array of steps, or one
// tool call ({tool, args}). The same server code runs it (callTool: codes, ran, receipts, the write lock), the reply is
// printed as JSON on stdout, and the exit code says what happened, so a script can branch without parsing text:
//   0 ok · 1 failed, nothing ran (fix the job) · 2 failed part-way (check the document; undo with history) ·
//   3 outcome unknown (check `status {call}` before running it again) · 4 a dry run found problems · 64 usage.
// Illustrator is never launched unless --launch is given.
import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export const USAGE = `Usage: chandelier-mcp run <job.json> [--dry-run] [--key <key>] [--launch] [--quiet]
  job.json: batch arguments {steps: [{tool, args}], expect_doc?, key?, files?, ...}, an array of steps, or {tool, args}
  --dry-run  check the steps against the active document (batch) or the files (batch files); change nothing
  --key      run the job at most once under this key (a second run returns the first one's reply)
  --launch   start Illustrator if it is not running (otherwise the job fails with E_NOT_RUNNING)
  --quiet    print nothing; only the exit code
Exit codes: 0 ok, 1 failed and nothing ran, 2 failed part-way, 3 outcome unknown (status {call} first), 4 dry run found problems, 64 usage.`;

export interface Job { tool: string; args: Record<string, unknown> }

/** The tool call a job file stands for. */
export function jobOf(raw: unknown): Job {
  if (Array.isArray(raw)) return { tool: 'batch', args: { steps: raw } };
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    if (typeof o.tool === 'string') return { tool: o.tool, args: (o.args as Record<string, unknown>) ?? {} };
    if (Array.isArray(o.steps) || typeof o.steps_file === 'string') return { tool: 'batch', args: o };
  }
  throw new Error('the job must be {steps: [...]} (batch arguments), an array of steps, or {tool, args}');
}

/** Exit code of a reply (see the header). */
export function exitCode(r: CallToolResult, dryRun: boolean): number {
  const t = (r.content?.find((c) => c.type === 'text') as { text?: string } | undefined)?.text ?? '';
  let j: Record<string, unknown> | null = null;
  try { j = JSON.parse(t); } catch { /* plain text */ }
  if (!r.isError) return dryRun && j && j.ok === false ? 4 : 0;
  const ran = j?.ran;
  return ran === 'maybe' ? 3 : ran === 'yes' ? 2 : 1;
}

export async function runJob(argv: string[], out: (s: string) => void = (s) => process.stdout.write(s + '\n'), err: (s: string) => void = (s) => process.stderr.write(s + '\n')): Promise<number> {
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const ki = argv.indexOf('--key'), key = ki >= 0 ? argv[ki + 1] : undefined;
  const files = argv.filter((a, i) => !a.startsWith('--') && !(ki >= 0 && i === ki + 1));
  const unknown = [...flags].filter((f) => !['--dry-run', '--key', '--launch', '--quiet', '--help'].includes(f));
  if (flags.has('--help') || files.length !== 1 || unknown.length || (ki >= 0 && !key)) {
    err((unknown.length ? `Unknown option: ${unknown.join(' ')}\n` : '') + USAGE);
    return flags.has('--help') && !unknown.length ? 0 : 64;
  }
  let job: Job;
  try { job = jobOf(JSON.parse(readFileSync(resolve(files[0]), 'utf8'))); } catch (e) { err(`${files[0]}: ${(e as Error).message}`); return 64; }
  const dry = flags.has('--dry-run');
  if (dry) { if (job.tool !== 'batch') { err('--dry-run works with batch jobs'); return 64; } job.args.dry_run = true; }
  if (key) job.args.key = key;

  const { createServer, callTool } = await import('./server.js');
  (await import('./private-dir.js')).privateDir();
  const { ctx } = createServer();
  const say = (r: CallToolResult) => { if (!flags.has('--quiet')) out(r.content.filter((c) => c.type === 'text').map((c) => (c as { text: string }).text).join('\n')); };
  try {
    const tool = ctx.tools.get(job.tool);
    if (!tool) { err(`unknown tool "${job.tool}"`); return 64; }
    const status = ctx.tools.get('status')!;
    const st = await callTool(status, flags.has('--launch') ? { launch: true } : {}, ctx);
    if (st.isError || /"running":false/.test((st.content[0] as { text: string }).text)) {
      say({ isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'Illustrator is not running. Start it, or run again with --launch.', code: 'E_NOT_RUNNING', ran: 'no' }) }] });
      return 1;
    }
    const r = await callTool(tool, job.args, ctx);
    say(r);
    return exitCode(r, dry);
  } finally {
    ctx.lock?.releaseAll();
    ctx.T.stop();
    rmSync(ctx.tmp, { recursive: true, force: true });
  }
}
