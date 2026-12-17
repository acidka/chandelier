// S2 (pre-1.0): ~/.chandelier holds the panel's port and token, call receipts and chats. On macOS the folder is 0700
// and the files 0600; Windows ignores those modes, so there the folder gets an ACL with only the user and SYSTEM
// (inheritance off, so the files inside inherit just these two). The panel does the same (src/cep/panel-core.js).
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const chandelierDir = (home = homedir()): string => join(home, '.chandelier');

/** The current user's SID from `whoami /user /fo csv /nh` ("pc\\ann","S-1-5-21-…"), or null. */
export function sidOf(out: string): string | null {
  const m = /"(S-1-\d+(?:-\d+)+)"\s*$/.exec(String(out).trim());
  return m ? m[1] : null;
}

/** Lock ~/.chandelier down to the user and SYSTEM, in an order that can't lock the user out: the user's SID (never a
 * name that might not resolve) and SYSTEM get explicit full access first; only when that worked does the folder stop
 * inheriting. Any failure leaves the folder as it was. Returns what happened, for tests and doctor. */
export function lockDown(dir: string, exec: (cmd: string, args: string[]) => string): 'locked' | 'no-sid' | 'grant-failed' | 'inherit-failed' {
  let sid: string | null = null;
  try { sid = sidOf(exec('whoami', ['/user', '/fo', 'csv', '/nh'])); } catch { /* no whoami */ }
  if (!sid) return 'no-sid';
  try { exec('icacls', [dir, '/grant:r', `*${sid}:(OI)(CI)F`, '/grant:r', '*S-1-5-18:(OI)(CI)F']); } catch { return 'grant-failed'; }
  try { exec('icacls', [dir, '/inheritance:r']); } catch { return 'inherit-failed'; }
  return 'locked';
}

const run = (c: string, a: string[]): string => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });

let done = false;
/** Create ~/.chandelier private (once per process); never throws. */
export function privateDir(o: { dir?: string; platform?: NodeJS.Platform; exec?: (cmd: string, args: string[]) => string } = {}): void {
  if (done && !o.dir) return;
  done = true;
  const dir = o.dir ?? chandelierDir();
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if ((o.platform ?? process.platform) !== 'win32') return;
    lockDown(dir, o.exec ?? run);
  } catch { /* a locked-down or read-only home: the files are still written with their modes */ }
}
