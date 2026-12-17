// `npx chandelier-mcp doctor`: one report of what a bug report needs (production plan O1, issue #5): Node, the OS,
// Illustrator (running? which version? never launched), the panel (installed, copy or link, its version,
// PlayerDebugMode per CSXS, the starter, bridge-launch.json, panel.json and whether its process is alive, protocol),
// and the CHANDELIER_* settings. No document contents, no tokens. Exit code 1 when a check fails.
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { updateFile, updateOff, readCache, notice } from './update.js';
import { execFileSync } from 'node:child_process';
import { homedir, release, arch as osArch } from 'node:os';
import { join } from 'node:path';
import { VERSION } from './version.js';
import { PANEL_ID, extensionsDir } from './install-panel.js';
import { panelFile, PANEL_PROTOCOL } from './transport/panel.js';

export type Level = 'ok' | 'warn' | 'fail' | 'info';
export interface Check { level: Level; what: string }

const CSXS = [9, 10, 11, 12, 13, 14];
const MIN_NODE = [22, 15];

export interface DoctorEnv {
  platform: NodeJS.Platform;
  node: string;
  home: string;
  appData?: string;
  env: Record<string, string | undefined>;
  /** runs a command, returns stdout ('' on failure) */
  run: (cmd: string, args: string[]) => string;
  /** is a process with this pid alive */
  alive: (pid: number) => boolean;
  exists: (p: string) => boolean;
  read: (p: string) => string | null;
  /** the link target when p is a symlink/junction, else null */
  link: (p: string) => string | null;
}

export function realEnv(): DoctorEnv {
  return {
    platform: process.platform, node: process.versions.node, home: homedir(), appData: process.env.APPDATA, env: process.env,
    run: (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 }).trim(); } catch { return ''; } },
    alive: (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } },
    exists: existsSync,
    read: (p) => { try { return readFileSync(p, 'utf8'); } catch { return null; } },
    link: (p) => { try { return lstatSync(p).isSymbolicLink() ? readlinkSync(p) : null; } catch { return null; } },
  };
}

/** Illustrator processes: [{path, version}] — read from the process list, so Illustrator is never launched. */
export function illustrators(e: DoctorEnv): { path: string; version: string }[] {
  if (e.platform === 'win32') {
    const out = e.run('powershell', ['-NoProfile', '-Command',
      "Get-Process Illustrator -ErrorAction SilentlyContinue | ForEach-Object { $_.Path + '|' + $_.MainModule.FileVersionInfo.ProductVersion }"]);
    return out.split(/\r?\n/).filter(Boolean).map((l) => { const [path, version] = l.split('|'); return { path, version: version || '?' }; });
  }
  const out = e.run('ps', ['-axo', 'comm=']);
  const apps = [...new Set(out.split('\n').map((l) => l.trim().match(/^(.*\/Adobe Illustrator[^/]*\.app)\/Contents\/MacOS\/Adobe Illustrator$/)?.[1]).filter((x): x is string => !!x))];
  return apps.map((app) => ({ path: app, version: e.run('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', join(app, 'Contents', 'Info.plist')]) || '?' }));
}

const attr = (xml: string, name: string) => xml.match(new RegExp(`${name}="([^"]*)"`))?.[1];

export function doctor(e: DoctorEnv = realEnv()): Check[] {
  const c: Check[] = [];
  const add = (level: Level, what: string) => c.push({ level, what });
  const win = e.platform === 'win32';

  add('info', `chandelier-mcp ${VERSION}`);
  const [maj, min] = e.node.split('.').map(Number);
  const nodeOk = maj > MIN_NODE[0] || (maj === MIN_NODE[0] && min >= MIN_NODE[1]);
  add(nodeOk ? 'ok' : 'fail', `Node ${e.node}${nodeOk ? '' : ` (needs ${MIN_NODE.join('.')} or newer)`}`);
  const osv = win ? release() : (e.run('sw_vers', ['-productVersion']) || release());
  add('info', `${win ? 'Windows' : 'macOS'} ${osv} (${osArch()})`);

  // Illustrator
  const ais = illustrators(e);
  if (!ais.length) add('warn', 'Illustrator is not running (start it, or status {launch: true})');
  for (const a of ais) add('ok', `Illustrator ${a.version} running: ${a.path}`);
  if (ais.length > 1) add('warn', `${ais.length} Illustrators running: CHANDELIER_APP picks one`);

  // the panel
  const dir = join(extensionsDir(e.platform, e.home, e.appData), PANEL_ID);
  const manifest = e.read(join(dir, 'CSXS', 'manifest.xml'));
  if (!manifest) add('info', `panel not installed (${dir}); only needed for CHANDELIER_TRANSPORT=panel`);
  else {
    const v = attr(manifest, 'ExtensionBundleVersion') ?? '?';
    const target = e.link(dir);
    add(v === VERSION ? 'ok' : 'warn', `panel ${v} installed (${target ? `linked to ${target}` : 'copy'})${v === VERSION ? '' : `: differs from the server (${VERSION}); run install-panel again`}`);
    add(manifest.includes(`${PANEL_ID}.starter`) ? 'ok' : 'warn', manifest.includes(`${PANEL_ID}.starter`) ? 'starter present (opens the panel at launch)' : 'no starter in the panel manifest (older panel: it will not open at launch)');
    const launch = e.read(join(dir, 'bridge-launch.json'));
    if (!launch) add('warn', 'bridge-launch.json missing (the panel cannot start the Codex bridge): run install-panel again');
    else {
      try {
        const l = JSON.parse(launch) as { node?: string; entry?: string };
        const missing = [l.node, l.entry].filter((p) => !p || !e.exists(p));
        add(missing.length ? 'warn' : 'ok', missing.length ? `bridge-launch.json points to missing ${missing.join(', ')}: run install-panel again` : `bridge-launch.json: ${l.node} ${l.entry}`);
      } catch { add('warn', 'bridge-launch.json unreadable: run install-panel again'); }
    }
    // PlayerDebugMode, per CEP version
    const on: number[] = [], off: number[] = [];
    for (const n of CSXS) {
      const out = win
        ? e.run('reg', ['query', `HKCU\\Software\\Adobe\\CSXS.${n}`, '/v', 'PlayerDebugMode'])
        : e.run('defaults', ['read', `com.adobe.CSXS.${n}`, 'PlayerDebugMode']);
      (/(^|\s)1\s*$/.test(out) ? on : off).push(n);
    }
    add(off.length ? 'warn' : 'ok', off.length ? `PlayerDebugMode off for CSXS ${off.join(', ')} (Illustrator 29 uses 11, 30+ uses 12): run install-panel again` : `PlayerDebugMode=1 for CSXS ${CSXS[0]}–${CSXS[CSXS.length - 1]}`);
  }

  // panel.json: written by a running panel
  const pf = panelFile(e.home);
  const raw = e.read(pf);
  if (raw == null) add('info', 'panel not open (no panel.json)');
  else {
    try {
      const p = JSON.parse(raw) as { pid?: number; started?: string; version?: string; protocol?: number; port?: number };
      const live = typeof p.pid === 'number' && e.alive(p.pid);
      if (!live) add('warn', `panel.json left by a process that is gone (pid ${p.pid}, started ${p.started ?? '?'}): reopen the panel`);
      else {
        add('ok', `panel open: pid ${p.pid}, started ${p.started ?? '? (panel older than 0.8.10)'}, version ${p.version || '?'}, port ${p.port}`);
        add(p.protocol === PANEL_PROTOCOL ? 'ok' : 'fail', `panel protocol ${p.protocol ?? '?'}, server ${PANEL_PROTOCOL}${p.protocol === PANEL_PROTOCOL ? '' : ': update the older one'}`);
      }
    } catch { add('warn', `${pf} unreadable`); }
  }

  // update notice: what npm had at the last daily check (runDoctor's caller refreshes it first)
  if (!updateOff(e.env)) {
    const cache = readCache(e.read(updateFile(e.home)));
    const n = notice(cache);
    if (n) add('warn', `chandelier-mcp ${n.latest} is out (this is ${VERSION}): ${n.how}`);
    else if (cache) add('ok', `up to date (npm latest ${cache.latest}, checked ${new Date(cache.checked).toISOString().slice(0, 10)})`);
  }

  // settings (names and values; none of them is a secret)
  const set = Object.entries(e.env).filter(([k]) => k.startsWith('CHANDELIER_') || k === 'CODEX_YOLO').map(([k, v]) => `${k}=${v}`);
  add('info', set.length ? `settings: ${set.join(' ')}` : 'settings: defaults (no CHANDELIER_* variables in this shell; the MCP client may set its own)');
  return c;
}

/** The report as text; the home folder shows as ~ (the report goes into public issues). */
export function formatReport(checks: Check[], home = homedir()): string {
  const tag: Record<Level, string> = { ok: 'ok  ', warn: 'warn', fail: 'FAIL', info: '·   ' };
  const text = ['Chandelier doctor — paste this into a bug report', ...checks.map((x) => `${tag[x.level]} ${x.what}`)].join('\n');
  return home.length > 1 ? text.split(home).join('~') : text;
}

/** CLI entry: prints the report, returns the exit code. */
export function runDoctor(log: (s: string) => void = console.log, e: DoctorEnv = realEnv()): number {
  const checks = doctor(e);
  log(formatReport(checks, e.home));
  return checks.some((x) => x.level === 'fail') ? 1 : 0;
}
