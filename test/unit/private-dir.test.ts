// S2 (pre-1.0): ~/.chandelier private on Windows too (ACL: the user and SYSTEM), and the panel socket only for
// peers on this machine.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { privateDir, lockDown, sidOf } from '../../src/private-dir.js';

const require = createRequire(import.meta.url);
const core = require('../../src/cep/panel-core.js');

describe('private ~/.chandelier', () => {
  const SID = 'S-1-5-21-1004336348-1177238915-682003330-1001';
  const WHOAMI = `"pc\\ann","${SID}"\r\n`;
  /** a fake shell: records calls, answers whoami, fails the commands listed in `fail` */
  const shell = (fail: string[] = [], whoami = WHOAMI) => {
    const calls: string[][] = [];
    const exec = (c: string, a: string[]) => {
      calls.push([c, ...a]);
      const what = c === 'whoami' ? 'whoami' : a.includes('/inheritance:r') ? 'inherit' : 'grant';
      if (fail.includes(what)) throw new Error('failed: ' + what);
      return c === 'whoami' ? whoami : 'processed 1 file';
    };
    return { calls, exec };
  };

  it('server: SID and SYSTEM granted first, then inheritance off; mode 0700 elsewhere', () => {
    const { calls, exec } = shell();
    const dir = join(mkdtempSync(join(tmpdir(), 'aia-priv-')), '.chandelier');
    privateDir({ dir, platform: 'win32', exec });
    expect(calls).toEqual([
      ['whoami', '/user', '/fo', 'csv', '/nh'],
      ['icacls', dir, '/grant:r', `*${SID}:(OI)(CI)F`, '/grant:r', '*S-1-5-18:(OI)(CI)F'],
      ['icacls', dir, '/inheritance:r'],
    ]);
    const mac = join(mkdtempSync(join(tmpdir(), 'aia-priv-')), '.chandelier');
    privateDir({ dir: mac, platform: 'darwin', exec: () => { throw new Error('no icacls on macOS'); } });
    if (process.platform !== 'win32') expect(statSync(mac).mode & 0o777).toBe(0o700);
  });

  it('a failure never removes inheritance: no SID, the grant fails, whoami missing', () => {
    expect(sidOf(WHOAMI)).toBe(SID);
    expect(sidOf('"pc\\ann","not a sid"')).toBeNull();
    expect(sidOf('')).toBeNull();
    for (const [fail, whoami, result] of [[[], 'garbage', 'no-sid'], [['whoami'], WHOAMI, 'no-sid'], [['grant'], WHOAMI, 'grant-failed'], [['inherit'], WHOAMI, 'inherit-failed']] as const) {
      const { calls, exec } = shell([...fail], whoami);
      expect(lockDown('D', exec)).toBe(result);
      // inheritance is only ever removed after a grant that worked
      expect(calls.some((c) => c.includes('/inheritance:r'))).toBe(result === 'inherit-failed');
    }
    expect(lockDown('D', shell().exec)).toBe('locked');
    expect(() => privateDir({ dir: join(mkdtempSync(join(tmpdir(), 'aia-priv-')), 'x'), platform: 'win32', exec: () => { throw new Error('denied'); } })).not.toThrow();
  });

  it('panel: the same calls in the same order, once per folder; a failed grant stops it', () => {
    const a = shell();
    core.privateDir('C:\\u\\.chandelier', 'win32', a.exec);
    core.privateDir('C:\\u\\.chandelier', 'win32', a.exec);
    expect(a.calls).toEqual([
      ['whoami', '/user', '/fo', 'csv', '/nh'],
      ['icacls', 'C:\\u\\.chandelier', '/grant:r', `*${SID}:(OI)(CI)F`, '/grant:r', '*S-1-5-18:(OI)(CI)F'],
      ['icacls', 'C:\\u\\.chandelier', '/inheritance:r'],
    ]);
    const b = shell(['grant']);
    expect(() => core.privateDir('C:\\v\\.chandelier', 'win32', b.exec)).not.toThrow();
    expect(b.calls.some((c) => c.includes('/inheritance:r'))).toBe(false);
    const c = shell([], 'nothing useful');
    core.privateDir('C:\\w\\.chandelier', 'win32', c.exec);
    expect(c.calls).toEqual([['whoami', '/user', '/fo', 'csv', '/nh']]);
  });
  it('panel socket: loopback peers only', () => {
    for (const a of ['127.0.0.1', '127.1.2.3', '::1', '::ffff:127.0.0.1']) expect(core.isLoopback(a)).toBe(true);
    for (const a of ['192.168.1.5', '::ffff:10.0.0.2', 'fe80::1', '', undefined]) expect(core.isLoopback(a)).toBe(false);
  });
});
