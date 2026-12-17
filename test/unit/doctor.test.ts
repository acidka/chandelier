// chandelier-mcp doctor (production plan O1): the report from a fake machine, no Illustrator or panel needed.
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { doctor, formatReport, runDoctor, type DoctorEnv } from '../../src/doctor.js';
import { VERSION } from '../../src/version.js';

const HOME = '/Users/someone';
const EXT = join(HOME, 'Library/Application Support/Adobe/CEP/extensions/io.github.acidka.chandelier');
const manifest = (v: string, starter = true) => `<ExtensionManifest ExtensionBundleVersion="${v}"><Extension Id="io.github.acidka.chandelier.panel"/>${starter ? '<Extension Id="io.github.acidka.chandelier.starter"/>' : ''}</ExtensionManifest>`;

function fakeEnv(o: { files?: Record<string, string>; ps?: string; debug?: number[]; alive?: number[]; node?: string; env?: Record<string, string> } = {}): DoctorEnv {
  const files = o.files ?? {};
  return {
    platform: 'darwin', node: o.node ?? '22.15.0', home: HOME, env: o.env ?? {},
    run: (cmd, args) => {
      if (cmd === 'ps') return o.ps ?? '/sbin/launchd\n';
      if (cmd === 'plutil') return '29.1.0';
      if (cmd === 'sw_vers') return '15.1';
      if (cmd === 'defaults') return (o.debug ?? []).includes(Number(args[1].split('.').pop())) ? '1' : '';
      return '';
    },
    alive: (pid) => (o.alive ?? []).includes(pid),
    exists: (p) => p in files || p.startsWith('/usr'),
    read: (p) => files[p] ?? null,
    link: () => null,
  };
}
const levels = (e: DoctorEnv) => Object.fromEntries(doctor(e).map((c) => [c.what.split(/[ :(]/)[0] + (c.what.includes('protocol') ? '-protocol' : ''), c.level]));

describe('doctor', () => {
  it('nothing installed, Illustrator closed: warns, does not fail', () => {
    const out: string[] = [];
    expect(runDoctor((s) => out.push(s), fakeEnv())).toBe(0);
    expect(out[0]).toMatch(/warn Illustrator is not running/);
    expect(out[0]).toMatch(/panel not installed/);
    expect(out[0]).not.toContain(HOME); // home shown as ~
  });

  it('update notice from the daily npm check (none when off or never checked)', () => {
    const f = join(HOME, '.chandelier', 'update.json');
    const what = (files: Record<string, string>, env: Record<string, string> = {}) => doctor(fakeEnv({ files, env })).find((c) => /npm latest|is out/.test(c.what));
    expect(what({ [f]: JSON.stringify({ checked: 0, latest: '99.0.0' }) })).toMatchObject({ level: 'warn', what: expect.stringContaining(`chandelier-mcp 99.0.0 is out (this is ${VERSION})`) });
    expect(what({ [f]: JSON.stringify({ checked: 0, latest: VERSION }) })?.level).toBe('ok');
    expect(what({ [f]: JSON.stringify({ checked: 0, latest: '99.0.0' }) }, { CHANDELIER_UPDATE_CHECK: '0' })).toBeUndefined();
    expect(what({})).toBeUndefined();
  });

  it('old Node fails', () => {
    expect(runDoctor(() => {}, fakeEnv({ node: '20.11.0' }))).toBe(1);
  });

  it('reads Illustrator from the process list (never launches it)', () => {
    const checks = doctor(fakeEnv({ ps: '/Applications/Adobe Illustrator 2025/Adobe Illustrator.app/Contents/MacOS/Adobe Illustrator\n/bin/zsh' }));
    expect(checks.find((c) => c.what.startsWith('Illustrator'))).toEqual({ level: 'ok', what: 'Illustrator 29.1.0 running: /Applications/Adobe Illustrator 2025/Adobe Illustrator.app' });
  });

  it('panel installed and open: versions, PlayerDebugMode, bridge-launch, protocol', () => {
    const e = fakeEnv({
      debug: [9, 10, 11, 12, 13, 14], alive: [42], ps: '/Applications/Adobe Illustrator 2025/Adobe Illustrator.app/Contents/MacOS/Adobe Illustrator',
      files: {
        [join(EXT, 'CSXS/manifest.xml')]: manifest(VERSION),
        [join(EXT, 'bridge-launch.json')]: JSON.stringify({ node: '/usr/bin/node', entry: '/usr/lib/index.js' }),
        [join(HOME, '.chandelier/panel.json')]: JSON.stringify({ port: 5000, token: 'secret-token', pid: 42, started: '2026-12-16T10:00:00Z', version: VERSION, protocol: 1 }),
      },
    });
    const text = formatReport(doctor(e), HOME);
    expect(text).not.toMatch(/warn|FAIL/);
    expect(text).toMatch(/ok {3}panel open: pid 42/);
    expect(text).toMatch(/ok {3}panel protocol 1, server 1/);
    expect(text).not.toContain('secret-token');
  });

  it('stale panel.json, old panel, PlayerDebugMode missing, protocol mismatch', () => {
    const files = {
      [join(EXT, 'CSXS/manifest.xml')]: manifest('0.8.9', false),
      [join(HOME, '.chandelier/panel.json')]: JSON.stringify({ pid: 7, protocol: 1 }),
    };
    const stale = formatReport(doctor(fakeEnv({ files, debug: [9, 10, 11] })), HOME);
    expect(stale).toMatch(/warn panel 0\.8\.9 installed \(copy\): differs from the server/);
    expect(stale).toMatch(/warn no starter/);
    expect(stale).toMatch(/warn bridge-launch\.json missing/);
    expect(stale).toMatch(/warn PlayerDebugMode off for CSXS 12, 13, 14/);
    expect(stale).toMatch(/warn panel\.json left by a process that is gone \(pid 7/);
    files[join(HOME, '.chandelier/panel.json')] = JSON.stringify({ pid: 7, protocol: 2 });
    expect(runDoctor(() => {}, fakeEnv({ files, alive: [7] }))).toBe(1);
    expect(levels(fakeEnv({ files, alive: [7] }))['panel-protocol']).toBe('fail');
  });

  it('lists CHANDELIER_* settings', () => {
    expect(formatReport(doctor(fakeEnv({ env: { CHANDELIER_TRANSPORT: 'panel', PATH: '/bin' } })))).toMatch(/settings: CHANDELIER_TRANSPORT=panel$/m);
  });
});
