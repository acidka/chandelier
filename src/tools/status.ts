import { z } from 'zod';
import type { ToolDef } from './types.js';
import { text, fail, J, fullDescription } from './types.js';
import type { Ctx } from './types.js';
import { scriptPath } from '../platform.js';
import { RUNTIME_VERSION } from '../runtime.js';
import { VERSION } from '../version.js';
import { guideNames, guideText } from '../skill.js';
import { PanelTransport } from '../transport/panel.js';
import { callStatus } from './receipt.js';
import { cachedNotice, refreshInBackground } from '../update.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { extensionsDir, isArm, PANEL_ID } from '../install-panel.js';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const status: ToolDef = {
  name: 'status',
  description: 'Illustrator and server state: running, version, documents (created_here), settings, last_call (finished? created uuids: check after a timeout), latency, transport (panel | bridge) and panel {connected, version, protocol} in panel mode. launch:true starts Illustrator (waits ≤2 min). restart:true quits, relaunches and reopens the documents (refused while any is unsaved) — for repeated MRAP errors. guide:"main"|"recreate"|… returns the Illustrator skill, guide:<tool name> its full description (no Illustrator needed). call: the call id of a run_script/batch reply → did it finish, ok? ("list": logged calls with a key). capabilities:true: what this Illustrator and platform offer (PDF/X presets by their local names, export formats, image trace, the panel). Not needed before other tools.',
  shape: { launch: z.boolean().optional(), restart: z.boolean().optional(), guide: z.string().optional(), call: z.string().optional(), capabilities: z.boolean().optional() },
  async run(a, ctx) {
    const { T, rt, settings, created } = ctx;
    if (a.guide !== undefined) {
      // a tool's name → its whole description (tools/list carries the short part, T1)
      const tool = ctx.tools?.get(String(a.guide).trim());
      if (tool) return text(`${tool.name}: ${fullDescription(tool)}`);
      const g = guideText(a.guide);
      return g ? text(g) : fail(`unknown guide "${a.guide}": ${guideNames().join(', ') || 'none (skill files missing from this install)'}; or a tool's name for its full description`);
    }
    if (a.restart) return restart(ctx);
    if (a.call !== undefined) return callStatus(ctx, a.call);
    let run = await T.call('running');
    if (!run.ok) return fail(run.error ?? 'bridge error');
    if (run.result !== 'yes') {
      if (!a.launch) { const update = cachedNotice(); return text({ running: false, hint: 'Start Adobe Illustrator, or call status with launch:true.', ...(update ? { update } : {}) }); }
      const err = await launchAndWait(ctx);
      if (err) return fail(err);
    }
    if (a.capabilities) return capabilities(ctx);
    const t = performance.now();
    const env = await rt.cmd('status');
    if (!env.ok) return fail(env.error ?? 'status failed');
    const v = env.data as { documents: { name: string }[] } & Record<string, unknown>;
    const latency = Math.round((performance.now() - t) * 10) / 10;
    for (const d of v.documents as any[]) if (created.has(d.name)) d.created_here = true;
    const { timeout, ...rest } = settings;
    const session = rt.session ? { hours: Math.round(rt.session.min / 6) / 10, calls: rt.session.calls } : undefined;
    refreshInBackground(); // once a day; the next status shows what it found
    const update = cachedNotice();
    return text({ running: true, ...v, settings: { ...rest, timeout }, latency_ms: latency, runtime: RUNTIME_VERSION, runtime_loads: rt.loads, bridge_spawns: T.spawns, server: VERSION, ...transportInfo(T), session, ...(update ? { update } : {}) });
  },
};

/** status {capabilities} (0.10): the runtime's facts plus the server's (platform, the panel), and what follows from
 * them, so an agent picks a path without trying it. */
async function capabilities(ctx: Ctx) {
  const env = await ctx.rt.cmd<Record<string, unknown> & { major: number; locale: string; pdf_x4: string | null }>('capabilities');
  if (!env.ok || !env.data) return fail(env.error ?? 'capabilities failed');
  const c = env.data;
  const win = process.platform === 'win32';
  const panelPossible = !(win && isArm());
  const notes: string[] = [];
  if (!c.pdf_x4) notes.push('No PDF/X-4 preset installed: export {format: "pdf"} falls back to Illustrator\'s default PDF settings (not PDF/X).');
  else if (c.pdf_x4 !== '[PDF/X-4:2008]') notes.push(`PDF/X-4 preset is named "${c.pdf_x4}" here; export picks it by itself.`);
  if (!panelPossible) notes.push('Windows on ARM: Illustrator loads only Adobe\'s own panels, so the Chandelier panel (events, chat) is not available; the OS bridge works.');
  return text({
    illustrator: { version: c.version, major: c.major, locale: c.locale, os: c.os },
    export: { formats: c.formats, pdf_x4: c.pdf_x4, pdf_x1a: c.pdf_x1a, pdf_presets: c.pdf_presets },
    fonts: c.fonts, image_trace: c.image_trace,
    panel: { possible: panelPossible, installed: existsSync(join(extensionsDir(), PANEL_ID)), ...transportInfo(ctx.T).panel },
    server: { version: VERSION, platform: process.platform, arch: process.arch, node: process.versions.node, ...transportInfo(ctx.T), tools: process.env.CHANDELIER_TOOLS === 'lean' ? 'lean' : 'full' },
    notes: notes.length ? notes : undefined,
  });
}

/** Which way calls go (issue #5): "panel" while the panel is connected, else "bridge" (the OS bridge); in panel mode
 * also the panel's version and protocol. */
export function transportInfo(T: Ctx['T']): { transport: 'panel' | 'bridge'; panel?: { connected: boolean; version?: string; protocol?: number } } {
  if (!(T instanceof PanelTransport)) return { transport: 'bridge' };
  if (!T.connected) return { transport: 'bridge', panel: { connected: false } };
  return { transport: 'panel', panel: { connected: true, version: T.panelVersion || undefined, protocol: T.panelProtocol ?? undefined } };
}

/** Launch Illustrator and wait until the runtime answers (up to 2 min). Returns an error message or null. */
async function launchAndWait({ T, rt }: Ctx): Promise<string | null> {
  const l = await T.call('launch', { timeout: 120 });
  if (!l.ok) return 'Could not launch Illustrator: ' + l.error;
  const until = Date.now() + 120_000;
  while (Date.now() < until) {
    const env = await rt.cmd('ping', {}, 20);
    if (env.ok) return null;
    await sleep(2000);
  }
  return 'Illustrator was launched but did not answer within 2 minutes (a dialog may be open).';
}

type Doc = { name: string; saved: boolean; active?: boolean; path: string | null };

/**
 * status {restart}: the "save, restart, continue" routine for long sessions (repeated MRAP). Refuses while any open
 * document has unsaved changes or was never saved — a restart must never lose work — and names them. Otherwise quits
 * Illustrator (nothing to ask), relaunches it, reopens the documents in their order and re-activates the active one.
 */
async function restart(ctx: Ctx) {
  const { T, rt, created } = ctx;
  const t0 = performance.now();
  const run = await T.call('running');
  if (!run.ok) return fail(run.error ?? 'bridge error');
  if (run.result !== 'yes') return fail('Illustrator is not running: nothing to restart. Use status {launch:true}.');
  const env = await rt.cmd('status');
  if (!env.ok) return fail(env.error ?? 'status failed');
  const docs = (env.data as { documents: Doc[] }).documents;
  const blocked = docs.filter((d) => !d.saved || !d.path);
  if (blocked.length) {
    return fail(J({
      error: 'Not restarting: these documents have unsaved changes or were never saved. Save them (documents save / save_as) or close them, then retry.',
      documents: blocked.map((d) => ({ name: d.name, saved: d.saved, path: d.path, created_here: created.has(d.name) || undefined })),
    }));
  }
  // alerts off first: a quit can otherwise stop at "Some files are missing or modified in the Links panel…" and wait
  // for an answer (bugs.md #4); every document is saved at this point, so nothing is lost
  await T.js('try { app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS; } catch (e) {} "ok"', 10);
  const q = await T.call('quit', { timeout: 60 });
  if (!q.ok) return fail('Could not quit Illustrator: ' + q.error);
  const until = Date.now() + 60_000;
  while (Date.now() < until) {
    const r = await T.call('running');
    if (r.ok && r.result === 'no') break;
    await sleep(1000);
  }
  const still = await T.call('running');
  if (still.ok && still.result === 'yes') return fail('Illustrator did not quit within 60 s (a dialog may be open in Illustrator).');
  const err = await launchAndWait(ctx);
  if (err) return fail(err);
  const reopened: string[] = [], failed: { path: string; error: string }[] = [];
  for (const d of docs) {
    const o = await rt.cmd<{ name: string }>('documents', { action: 'open', path: scriptPath(d.path as string) });
    if (o.ok && o.data) reopened.push(o.data.name); else failed.push({ path: d.path as string, error: o.error ?? 'open failed' });
  }
  const active = docs.find((d) => d.active);
  if (active && reopened.includes(active.name)) await rt.cmd('documents', { action: 'activate', name: active.name });
  return text({ restarted: true, reopened, failed: failed.length ? failed : undefined, runtime_loads: rt.loads, s: Math.round((performance.now() - t0) / 100) / 10 });
}
