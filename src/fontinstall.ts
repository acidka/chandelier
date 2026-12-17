// fonts {install} (0.10): put a font file the user names into the user's own font folder, so a preflight
// missing_font can be fixed without leaving the agent. Only that file, never a download; nothing system-wide (no admin
// rights): macOS ~/Library/Fonts; Windows %LOCALAPPDATA%\Microsoft\Windows\Fonts plus its per-user registry entry.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { fontFileFaces } from './fontfiles.js';

export interface Installed { file: string; to: string; ps: string[]; family: string; already?: boolean }

export function userFontDir(platform: NodeJS.Platform = process.platform, home = homedir(), env: Record<string, string | undefined> = process.env): string {
  return platform === 'win32'
    ? join(env.LOCALAPPDATA ?? join(home, 'AppData', 'Local'), 'Microsoft', 'Windows', 'Fonts')
    : join(home, 'Library', 'Fonts');
}

const EXT = new Set(['.otf', '.ttf', '.ttc', '.otc']);

export function installFont(path: string, o: { platform?: NodeJS.Platform; dir?: string; exec?: (cmd: string, args: string[]) => void } = {}): Installed {
  const platform = o.platform ?? process.platform;
  const file = resolve(path);
  if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`no font file at ${file}`);
  if (!EXT.has(extname(file).toLowerCase())) throw new Error(`${basename(file)}: give an .otf, .ttf, .ttc or .otc file`);
  const faces = fontFileFaces(file);
  if (!faces.length) throw new Error(`${basename(file)} is not an OpenType or TrueType font that can be read`);
  const ps = faces.flatMap((f) => f.ps), family = faces[0].family;
  const dir = o.dir ?? userFontDir(platform);
  const to = join(dir, basename(file));
  if (existsSync(to)) {
    if (statSync(to).size === statSync(file).size) return { file, to, ps, family, already: true };
    throw new Error(`${to} exists and is a different file: not replacing it (remove or rename it first)`);
  }
  mkdirSync(dir, { recursive: true });
  copyFileSync(file, to);
  if (platform === 'win32') {
    const exec = o.exec ?? ((cmd: string, args: string[]) => { execFileSync(cmd, args, { stdio: 'ignore' }); });
    const kind = /\.(otf|otc)$/i.test(to) ? 'OpenType' : 'TrueType';
    exec('reg', ['add', 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts', '/v', `${family || basename(to)} (${kind})`, '/t', 'REG_SZ', '/d', to, '/f']);
  }
  return { file, to, ps, family };
}
