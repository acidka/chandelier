// README screenshots of the panel: the real src/cep page in headless Chrome, with a made-up chat instead of Illustrator
// (so no real document or message gets into the picture). Writes ../panel-dark.png and ../panel-light.png.
//   node docs/assets/readme/source/panel-shots.mjs      (CHROME=<path> when Chrome is elsewhere)
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'chandelier-shots-'));

// Runs in the page before panel.js: stands in for CEP, Node and panel-core.js.
function fakeHost() {
  const [page, gray] = location.hash.slice(1).split(',');
  const at = (min) => new Date(2027, 0, 2, 10, 30).getTime() + min * 60000;
  const RealDate = Date;
  window.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [at(8)])); } static now() { return at(8); } };
  const say = (type, min, text) => ({ type, text, t: at(min) });
  const info = {
    doc: 'Summer Fair A3.ai', chatName: 'Summer Fair A3.ai', otherDoc: false, chatKey: 'a', chatTitle: 'Make this red and a bit bigger',
    chat: [
      say('message', 0, 'Make this red and a bit bigger'),
      say('say', 1, 'Done. The headline uses the Brand Red swatch now and went from 64 to 72 pt.'),
      say('message', 7, 'Check it for print, fix what you find and export a PDF/X-4'),
    ],
    activity: 'working', chatClients: 1, listening: 1, agent: 'claude', agentClients: { claude: 1 }, port: 52814, sharing: true,
    sessions: [
      { key: 'a', title: 'Make this red and a bit bigger', name: 'Summer Fair A3.ai', t: at(7) },
      { key: 'b', title: 'Trace this sketch into clean shapes', name: 'Lemon label.ai', t: at(-95) },
      { key: 'c', title: 'Safe area and folds, please', name: 'Tri-fold menu.ai', t: at(-2000) },
      { key: 'd', title: 'One badge per row of guests.csv', name: 'Badges.ai', t: at(-4500) },
    ],
    recent: [
      { type: 'document', doc: 'Summer Fair A3.ai', t: at(-1) },
      { type: 'selection', count: 1, items: [{ name: 'Headline' }], t: at(0) },
      { type: 'saved', doc: 'Summer Fair A3.ai', t: at(3) },
      { type: 'selection', count: 3, items: [{ name: 'Dates' }], t: at(6) },
    ],
  };
  const level = Number(gray);
  window.__adobe_cep__ = {
    getHostEnvironment: () => JSON.stringify({ appLocale: 'en_US', appSkinInfo: { panelBackgroundColorSRGB: { color: { red: level, green: level, blue: level } } } }),
    getSystemPath: () => '/panel', addEventListener() {}, evalScript() {}, dispatchEvent() {}, closeExtension() {},
  };
  const panel = { start: async () => {}, info: () => info, stop() {}, poke() {}, deferSnapshot() {} };
  const modules = {
    path: { join: (...p) => p.join('/') }, fs: { readFileSync: () => '{}' },
    '/panel/panel-core.js': { createPanel: (o) => { o.onChange(info); return panel; } },
    '/panel/local-agents.js': { createLocalAgents: () => ({ detect: () => ({ claude: true, codex: true }) }) },
    '/panel/mouse-buttons.js': { createMouseButtons: () => ({ pressed: () => false, stop() {} }) },
  };
  window.cep_node = { require: (name) => modules[name] };
  addEventListener('load', () => document.querySelector(`[data-page="${page}"]`).click());
}

try {
  cpSync(join(here, '../../../../src/cep'), tmp, { recursive: true });
  const html = readFileSync(join(tmp, 'index.html'), 'utf8');
  writeFileSync(join(tmp, 'index.html'), html.replace('<script src="panel-i18n.js">', `<script>(${fakeHost})()</script>\n  <script src="panel-i18n.js">`));
  for (const [theme, gray] of [['dark', 50], ['light', 240]]) {
    const frames = ['chat', 'sessions', 'status'].map((p) => `<iframe src="index.html#${p},${gray}"></iframe>`).join('');
    const shot = join(tmp, `${theme}.html`), out = join(here, '..', `panel-${theme}.png`);
    writeFileSync(shot, `<!DOCTYPE html><style>body{margin:0;display:flex;gap:20px;padding:2px}iframe{width:320px;height:460px;border:0;border-radius:10px;box-shadow:0 0 0 1px ${theme === 'dark' ? '#5a5a5a' : '#c4c4c4'}}</style>${frames}`);
    execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=1004,464',
      '--allow-file-access-from-files', '--default-background-color=00000000', '--virtual-time-budget=3000',
      `--user-data-dir=${join(tmp, 'profile')}`, `--screenshot=${out}`, pathToFileURL(shot).href], { stdio: 'ignore', timeout: 60_000 });
    console.log(out, statSync(out).size);
  }
} finally { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
