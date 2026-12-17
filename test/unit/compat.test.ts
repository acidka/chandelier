// R4 (pre-1.0): staged upgrades (issue #5) — the panel and the server are updated at different times. This server
// with the last release's panel, and this panel with the last release's server, at protocol 1: scripts in order,
// non-ASCII, version and protocol, selection events, a panel message. The old side lives in test/fixtures/compat/
// (node scripts/compat-snapshot.mjs after each release).
import { describe, it, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PanelTransport, panelFile } from '../../src/transport/panel.js';

const require = createRequire(import.meta.url);
const FIX = fileURLToPath(new URL('../fixtures/compat/', import.meta.url));
const OLD = JSON.parse(readFileSync(join(FIX, 'package.json'), 'utf8')).chandelier as string;
const FAKE_BRIDGE = fileURLToPath(new URL('./fake-bridge.mjs', import.meta.url));
const sides = {
  panel: { now: require('../../src/cep/panel-core.js').createPanel, old: require(join(FIX, 'panel-core.cjs')).createPanel },
  server: { now: PanelTransport, old: (await import(join(FIX, 'transport', 'panel.js'))).PanelTransport as typeof PanelTransport },
};

const SNAP = '/*snapshot*/';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (f: () => boolean, ms = 3000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await sleep(10); return f(); };
let stop: (() => void)[] = [];
afterEach(() => { for (const s of stop.reverse()) s(); stop = []; });

async function pair(panelSide: 'now' | 'old', serverSide: 'now' | 'old') {
  const home = mkdtempSync(join(tmpdir(), 'aia-compat-'));
  const world = { doc: 'A.ai', docs: 1, saved: true, count: 0, items: [] as { uuid: string; type: string; name: string }[], snaps: 0 };
  const evalScript = (code: string, cb: (r: string) => void) => setTimeout(() => { if (code === SNAP) world.snaps++; cb(code === SNAP ? JSON.stringify(world) : 'ran:' + code); }, 2);
  const panel = sides.panel[panelSide]({ evalScript, snapshot: SNAP, home, pollMs: 20, version: panelSide === 'old' ? OLD : 'now' });
  await panel.start();
  const T = new sides.server[serverSide]({ file: panelFile(home), retryMs: 0, command: process.execPath, args: [FAKE_BRIDGE] });
  stop.push(() => rmSync(home, { recursive: true, force: true }), () => panel.stop(), () => T.stop());
  return { panel, T, world };
}

describe(`panel protocol 1: this build with ${OLD}`, () => {
  for (const [p, s] of [['old', 'now'], ['now', 'old']] as const) {
    it(`${p === 'old' ? OLD : 'this'} panel with ${s === 'old' ? OLD : 'this'} server`, async () => {
      const { panel, T, world } = await pair(p, s);
      const rs = await Promise.all([T.js('a'), T.js('b'), T.js('Січень')]);
      expect(rs.map((r) => r.result)).toEqual(['ran:a', 'ran:b', 'ran:\\u0421\\u0456\\u0447\\u0435\\u043d\\u044c']);
      expect(T.connected).toBe(true);
      expect(T.spawns).toBe(0); // never fell back to the OS bridge
      expect(T.panelProtocol).toBe(1);
      expect(T.panelVersion).toBe(p === 'old' ? OLD : 'now');
      // the panel's first snapshot is its baseline: a selection made before it is no change (a race under load)
      const seen = world.snaps;
      expect(await until(() => world.snaps >= seen + 2, 10000)).toBe(true);
      world.count = 1; world.items = [{ uuid: '42', type: 'TextFrame', name: 'Headline' }];
      expect(await until(() => T.events.since(0, ['selection']).length > 0)).toBe(true);
      expect(T.events.since(0, ['selection'])[0]).toMatchObject({ count: 1, items: [{ uuid: '42' }] });
      expect(panel.message('make this red')).toBe(true);
      expect(await until(() => T.events.since(0, ['message']).length > 0)).toBe(true);
      expect(T.events.since(0, ['message'])[0].text).toBe('make this red');
    });
  }
});
