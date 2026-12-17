// S2 (pre-1.0): ~/.chandelier private on Windows too (ACL: the user and SYSTEM), and the panel socket only for
// peers on this machine.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aclArgs, privateDir } from '../../src/private-dir.js';

const require = createRequire(import.meta.url);
const core = require('../../src/cep/panel-core.js');

describe('private ~/.chandelier', () => {
  const env = { USERNAME: 'ann', USERDOMAIN: 'PC' };
  it('server: icacls with only the user and SYSTEM, inheritance off; mode 0700 elsewhere', () => {
    const calls: string[][] = [];
    const dir = join(mkdtempSync(join(tmpdir(), 'aia-priv-')), '.chandelier');
    privateDir({ dir, platform: 'win32', env, exec: (c, a) => calls.push([c, ...a]) });
    expect(calls).toEqual([['icacls', dir, '/inheritance:r', '/grant:r', 'PC\\ann:(OI)(CI)F', '/grant:r', '*S-1-5-18:(OI)(CI)F']]);
    expect(aclArgs('x', { USERNAME: 'bo' })[3]).toBe('bo:(OI)(CI)F');
    const mac = join(mkdtempSync(join(tmpdir(), 'aia-priv-')), '.chandelier');
    privateDir({ dir: mac, platform: 'darwin', exec: () => { throw new Error('no icacls on macOS'); } });
    if (process.platform !== 'win32') expect(statSync(mac).mode & 0o777).toBe(0o700);
    expect(() => privateDir({ dir: mac, platform: 'win32', env, exec: () => { throw new Error('denied'); } })).not.toThrow();
  });
  it('panel: the same ACL, once per folder', () => {
    const calls: string[][] = [];
    core.privateDir('C:\\u\\.chandelier', 'win32', env, (c: string, a: string[]) => calls.push([c, ...a]));
    core.privateDir('C:\\u\\.chandelier', 'win32', env, (c: string, a: string[]) => calls.push([c, ...a]));
    expect(calls).toEqual([['icacls', 'C:\\u\\.chandelier', '/inheritance:r', '/grant:r', 'PC\\ann:(OI)(CI)F', '/grant:r', '*S-1-5-18:(OI)(CI)F']]);
  });
  it('panel socket: loopback peers only', () => {
    for (const a of ['127.0.0.1', '127.1.2.3', '::1', '::ffff:127.0.0.1']) expect(core.isLoopback(a)).toBe(true);
    for (const a of ['192.168.1.5', '::ffff:10.0.0.2', 'fe80::1', '', undefined]) expect(core.isLoopback(a)).toBe(false);
  });
});
