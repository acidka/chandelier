// Command receipts (issue #5): a run_script or batch call given a `key` goes to a small log in
// ~/.chandelier/calls.json (the last 50 such calls of every server on this machine). A client whose reply was lost (a
// timeout, a closed panel, a restarted server) asks status {call: id}; a repeat with the same key returns the stored
// reply instead of running again. Calls without a key are only in Illustrator's own record (src/tools/receipt.ts).
// The log is written before the call goes to Illustrator ("running") and again when its reply arrives, so a server
// that dies in between leaves "running" with a pid that is no longer alive: the outcome is then asked from
// Illustrator, which keeps its own record of the last 30 calls (until Illustrator restarts).
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';

export type CallStatus = 'running' | 'ok' | 'failed' | 'unknown';
export interface CallEntry {
  id: string;
  tool: string;
  key?: string;
  pid: number;
  started: string;
  status: CallStatus;
  finished?: string;
  ms?: number;
  doc?: string | null;
  error?: string;
  /** the reply's JSON text, clipped */
  reply?: string;
}

const MAX = 50;
const REPLY_MAX = 4000;

export function ledgerFile(): string {
  return process.env.CHANDELIER_CALLS_FILE || join(homedir(), '.chandelier', 'calls.json');
}

export function readLedger(file = ledgerFile()): CallEntry[] {
  try {
    const v = JSON.parse(readFileSync(file, 'utf8'));
    return Array.isArray(v?.calls) ? v.calls : [];
  } catch { return []; }
}

function write(list: CallEntry[], file: string): void {
  try {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    const tmp = `${file}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify({ version: 1, calls: list.slice(-MAX) }), { mode: 0o600 });
    renameSync(tmp, file);
  } catch { /* a log that cannot be written never fails the call */ }
}

/** Add or update an entry (by id). */
export function record(e: Partial<CallEntry> & { id: string }, file = ledgerFile()): void {
  const list = readLedger(file);
  const i = list.findIndex((x) => x.id === e.id);
  if (i >= 0) list[i] = { ...list[i], ...e };
  else list.push(e as CallEntry);
  if (e.reply && e.reply.length > REPLY_MAX) (i >= 0 ? list[i] : list[list.length - 1]).reply = e.reply.slice(0, REPLY_MAX) + '…';
  write(list, file);
}

export function findCall(id: string, file = ledgerFile()): CallEntry | undefined {
  return readLedger(file).find((x) => x.id === id);
}

/** The newest entry with this key. */
export function findKey(key: string, file = ledgerFile()): CallEntry | undefined {
  const list = readLedger(file);
  for (let i = list.length - 1; i >= 0; i--) if (list[i].key === key) return list[i];
  return undefined;
}

export function alive(pid: number): boolean {
  if (pid === process.pid) return true;
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
}
