// S2 (pre-1.0): ~/.chandelier holds the panel's port and token, call receipts and chats. On macOS the folder is 0700
// and the files 0600; Windows ignores those modes, so there the folder gets an ACL with only the user and SYSTEM
// (inheritance off, so the files inside inherit just these two). The panel does the same (src/cep/panel-core.js).
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const chandelierDir = (home = homedir()): string => join(home, '.chandelier');

/** The icacls arguments that leave only the current user and SYSTEM with access to `dir` and what it holds. */
export function aclArgs(dir: string, env: Record<string, string | undefined> = process.env): string[] {
  const user = env.USERDOMAIN && env.USERNAME ? `${env.USERDOMAIN}\\${env.USERNAME}` : env.USERNAME ?? '';
  return [dir, '/inheritance:r', '/grant:r', `${user}:(OI)(CI)F`, '/grant:r', '*S-1-5-18:(OI)(CI)F'];
}

let done = false;
/** Create ~/.chandelier private (once per process); never throws. */
export function privateDir(o: { dir?: string; platform?: NodeJS.Platform; exec?: (cmd: string, args: string[]) => void; env?: Record<string, string | undefined> } = {}): void {
  if (done && !o.dir) return;
  done = true;
  const dir = o.dir ?? chandelierDir();
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if ((o.platform ?? process.platform) !== 'win32') return;
    const env = o.env ?? process.env;
    if (!env.USERNAME) return;
    (o.exec ?? ((c: string, a: string[]) => { execFileSync(c, a, { stdio: 'ignore', windowsHide: true }); }))('icacls', aclArgs(dir, env));
  } catch { /* a locked-down or read-only home: the files are still written with their modes */ }
}
