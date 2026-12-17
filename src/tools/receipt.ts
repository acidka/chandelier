// Command receipts for run_script and batch (issue #5): every call's id in its reply (Illustrator keeps a record of the
// last 30 until it restarts: status {call}). A call with a `key` also goes to the log file (src/ledger.ts), which
// outlives the server and Illustrator, and runs only once: a repeat with that key returns the stored reply. Calls
// without a key write no file (interactive use pays nothing for a log it doesn't need).
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { Ctx } from './types.js';
import { text, fail } from './types.js';
import { record, findKey, findCall, readLedger, alive, type CallEntry, type CallStatus } from '../ledger.js';

export type Outcome = 'ok' | 'failed' | 'unknown';
export interface Ran { res: CallToolResult; outcome: Outcome; doc?: string | null; error?: string }

/** Illustrator's own record of a call (until Illustrator restarts): {call, cmd, finished, ok, ms, error?, doc, created}. */
export async function illustratorRecord(ctx: Ctx, id: string): Promise<Record<string, unknown> | null | undefined> {
  const env = await ctx.rt.cmd<{ calls: Record<string, unknown>[] }>('calls', { ids: [id] }, { timeout: 20 });
  if (!env.ok) return undefined; // Illustrator not answering: nothing known
  return env.data?.calls?.[0] ?? null;
}

/** An entry's outcome now: a "running" entry whose server is gone, or "unknown", is settled from Illustrator's record. */
export async function settle(ctx: Ctx, e: CallEntry): Promise<{ status: CallStatus; illustrator?: Record<string, unknown> | null }> {
  if (e.status === 'ok' || e.status === 'failed') return { status: e.status };
  if (e.status === 'running' && alive(e.pid) && e.pid !== process.pid) return { status: 'running' };
  const rec = await illustratorRecord(ctx, e.id);
  if (!rec) return { status: e.status === 'running' && e.pid === process.pid ? 'running' : 'unknown', illustrator: rec };
  if (!rec.finished) return { status: 'running', illustrator: rec };
  const status: CallStatus = rec.ok ? 'ok' : 'failed';
  record({ id: e.id, status, ms: rec.ms as number, doc: rec.doc as string, ...(rec.ok ? {} : { error: String(rec.error ?? '') }) });
  return { status, illustrator: rec };
}

export async function withReceipt(ctx: Ctx, tool: string, key: string | undefined, exec: (call: string) => Promise<Ran>): Promise<CallToolResult> {
  if (key !== undefined) {
    const prev = findKey(key);
    if (prev) {
      const { status, illustrator } = await settle(ctx, prev);
      if (status === 'ok') {
        let reply: unknown = null;
        try { reply = prev.reply ? JSON.parse(prev.reply) : null; } catch { reply = prev.reply; }
        return text({ already_done: true, key, call: prev.id, finished: prev.finished, reply, ...(reply === null ? { note: 'It finished in Illustrator, but its reply never arrived.' } : {}) });
      }
      if (status === 'running') return fail(`key "${key}": call ${prev.id} is still running. Wait, then status {call: "${prev.id}"}.`);
      if (status === 'unknown') return fail(`key "${key}": call ${prev.id} may or may not have run (no reply, and Illustrator has no record of it${illustrator === undefined ? ': Illustrator does not answer' : ', e.g. after a restart'}). Check the document, then retry with a new key.`);
      // failed: running it again is what the caller asks for
    }
  }
  const call = ctx.rt.newId();
  if (key === undefined) return (await exec(call)).res;
  const t = Date.now();
  record({ id: call, tool, key, pid: process.pid, started: new Date(t).toISOString(), status: 'running' });
  let ran: Ran;
  try { ran = await exec(call); } catch (e) {
    record({ id: call, status: 'unknown', finished: new Date().toISOString(), ms: Date.now() - t, error: (e as Error).message });
    throw e;
  }
  const first = ran.res.content[0];
  record({
    id: call, status: ran.outcome, finished: new Date().toISOString(), ms: Date.now() - t, doc: ran.doc ?? undefined,
    ...(ran.error ? { error: ran.error.slice(0, 500) } : {}),
    ...(ran.outcome === 'ok' && first?.type === 'text' ? { reply: first.text } : {}), // only a result is worth returning again
  });
  return ran.res;
}

/** status {call}: one entry settled ("list": the last 20 in short). */
export async function callStatus(ctx: Ctx, id: string): Promise<CallToolResult> {
  if (id === 'list') {
    return text({ calls: readLedger().slice(-20).reverse().map(({ reply: _r, pid: _p, ...e }) => e) });
  }
  const e = findCall(id);
  if (!e) {
    // not logged (another machine, or a call of another tool): Illustrator may still know it
    const rec = await illustratorRecord(ctx, id);
    return rec ? text({ call: id, status: rec.finished ? (rec.ok ? 'ok' : 'failed') : 'running', ...core(rec), illustrator: rec })
      : fail(`No call "${id}" in the log (${'~/.chandelier/calls.json'}) or in Illustrator. status {call: "list"} shows the recent ones.`);
  }
  const { status, illustrator } = await settle(ctx, e);
  const { reply, pid: _p, id: _id, ...rest } = e;
  let parsed: unknown = reply;
  try { parsed = reply ? JSON.parse(reply) : undefined; } catch { /* clipped: keep the text */ }
  // one shape (D3, promised on issue #5): call, status, ms, doc, error, created at the top in both; `id` is the
  // keyed reply's old name for `call`, kept until 1.0
  return text({ call: e.id, ...(illustrator ? core(illustrator) : {}), ...rest, status, id: e.id, ...(parsed !== undefined ? { reply: parsed } : {}), ...(illustrator ? { illustrator } : {}) });
}

/** The fields both shapes carry at the top, from Illustrator's record of the call. */
function core(rec: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of ['ms', 'doc', 'error', 'created']) if (rec[k] !== undefined && rec[k] !== null) out[k] = rec[k];
  return out;
}
