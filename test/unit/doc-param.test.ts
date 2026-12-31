// `doc` on a call: several documents at once from one server (src/tools/doc.ts)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import vm from 'node:vm';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DocLock } from '../../src/doclock.js';
import { callTool, createServer } from '../../src/server.js';
import { Runtime } from '../../src/runtime.js';
import { toolsTool } from '../../src/tools/tools_meta.js';
import { makeContext } from './shim.mjs';

const { ctx: world, doc } = makeContext() as any;
const mk = (name: string, dir = '') => ({ ...doc, name, saved: true, path: { fsName: dir }, fullName: { fsName: dir ? `${dir}/${name}` : name } });
const at = (p: string) => resolve(p).replace(/\\/g, '/'); // C:/jobs on Windows
const A = mk('A.ai', at('/jobs')), B = mk('B'), C1 = mk('run.ai', at('/one')), C2 = mk('run.ai', at('/two'));
const open = (...d: any[]) => { world.app.documents = Object.assign([...d], { length: d.length }); world.app.activeDocument = d[0]; };
// one script at a time, each after a pause, as Illustrator answers: calls sent together interleave between their steps
let queue: Promise<unknown> = Promise.resolve();
const T: any = {
  js: (src: string) => (queue = queue.then(async () => { await new Promise((r) => setTimeout(r, 1)); return { ok: true, result: String(vm.runInContext(src, world)) }; })),
  call: async () => ({ ok: true }), stop() {},
};
const { server, ctx } = createServer({ transport: T, lock: null });
const client = new Client({ name: 't', version: '0' });
const call = async (name: string, args: object) => { const r: any = await client.callTool({ name, arguments: args as any }); const t = r.content.map((c: any) => c.text).join('\n'); let j: any; try { j = JSON.parse(r.content[0].text); } catch { j = {}; } return { err: !!r.isError, j, t }; };
const where = (doc?: string) => call('run_script', { code: 'return app.activeDocument.name;', ...(doc ? { doc } : {}) });

beforeAll(async () => { const [x, y] = InMemoryTransport.createLinkedPair(); await server.connect(x); await client.connect(y); });
afterAll(() => client.close());
beforeEach(() => { open(A, B, C1, C2); ctx.rt.doc = null; });

describe('doc: a call names its document', () => {
  it('by name, by path, by name without its extension; the session\'s working document stays', async () => {
    await where();
    expect(ctx.rt.doc).toBe(at('/jobs/A.ai'));
    for (const [d, name] of [['B', 'B'], [at('/jobs/A.ai'), 'A.ai'], ['A', 'A.ai'], [at('/two/run.ai'), 'run.ai']]) {
      const r = await where(d);
      expect(r.j.result, d).toBe(name);
      expect(r.t).not.toMatch(/went back|switched/); // asked for: not the user's switch
    }
    expect(world.app.activeDocument).toBe(C2);
    expect(ctx.rt.doc).toBe(at('/jobs/A.ai'));
    const back = await where();
    expect(back.j.result).toBe('A.ai');
    expect(back.t).not.toMatch(/went back/);
  });
  it('still reports a switch the user made', async () => {
    await where(); await where('B');
    await where();
    world.app.activeDocument = B;
    expect((await where()).t).toMatch(/went back to/);
  });
  it('calls sent together each stay in their own document, with ids of their own', async () => {
    const rs = await Promise.all(Array.from({ length: 24 }, (_, i) => where(i % 2 ? 'A.ai' : 'B')));
    rs.forEach((r, i) => expect(r.j.result).toBe(i % 2 ? 'A.ai' : 'B'));
    expect(new Set(rs.map((r) => r.j.call)).size).toBe(24);
  });
  it('the session\'s own document saved under another name by a call with doc stays the working one; another does not become it', async () => {
    await where(); // the session works in A.ai
    const save = (d: any, name: string) => async () => { d.name = name; d.fullName = { fsName: `${at('/jobs')}/${name}` }; d.path = { fsName: at('/jobs') }; };
    const T2: any = { js: async (src: string) => { const r = await T.js(src); if (/"action":"save_as"/.test(src)) { await pending!(); return { ok: true, result: '\u0001' + JSON.stringify({ ok: true, data: {}, docKey: world.app.activeDocument.fullName.fsName }) }; } return r; } };
    let pending: (() => Promise<void>) | undefined;
    const rt = new Runtime(T2);
    const D = mk('D'), E = mk('E'); open(D, E);
    await rt.cmd('document_info');
    expect(rt.doc).toBe('name:D');
    pending = save(E, 'E.ai'); await rt.at('name:E').cmd('documents', { action: 'save_as' });
    expect(rt.doc).toBe('name:D');
    pending = save(D, 'D.ai'); await rt.at('name:D').cmd('documents', { action: 'save_as' });
    expect(rt.doc).toBe(at('/jobs/D.ai'));
  });
  it('not open, or two of one name: refused, nothing runs', async () => {
    world.ran = 0;
    const no = await call('run_script', { code: '$.global.ran++;', doc: 'Gone.ai' });
    expect(no.j).toMatchObject({ code: 'E_NO_DOCUMENT', ran: 'no', error: expect.stringMatching(/"Gone.ai" is not open.*"A.ai", "B"/) });
    const two = await call('run_script', { code: '$.global.ran++;', doc: 'run.ai' });
    expect(two.j).toMatchObject({ code: 'E_ARGS', ran: 'no', error: expect.stringMatching(/\/one\/run.ai, .*\/two\/run.ai/) });
    expect(world.ran).toBe(0);
  });
  it('closed between the lookup and the call: refused, not run in the active one', async () => {
    await where();
    const view = ctx.rt.at('name:B');
    open(A);
    const env = await view.cmd('script', { code: 'return 1;', args: [] });
    expect(env).toMatchObject({ ok: false, error: expect.stringMatching(/B is not open any more/) });
    expect(view.doc).toBe('name:B');
  });
  it('the write lock is the named document\'s, also through the lean profile\'s tools {call}', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'aia-doc-'));
    const lock = (pid: number) => new DocLock({ dir, pid, wait: 0, alive: () => true });
    lock(901).hold('name:B', 'batch');
    await where(); // the session works in A.ai
    const mine = { ...ctx, lock: lock(902) }, args = (doc: string) => ({ code: 'return app.activeDocument.name;', doc });
    const text = async (t: any, a: any) => ((await callTool(t, a, mine)).content[0] as any).text;
    const run = ctx.tools.get('run_script')!, lean = toolsTool(['run_script']);
    for (const f of [(d: string) => text(run, args(d)), (d: string) => text(lean, { call: 'run_script', args: args(d) })]) {
      expect(await f('B')).toMatch(/E_LOCKED/);
      expect(await f('A')).toMatch(/"result":"A.ai"/);
    }
  });
  it('a batch takes it for the whole batch, not per step nor with files; documents only where it means something', async () => {
    const steps = [{ tool: 'run_script', args: { code: 'return app.activeDocument.name;' } }];
    expect((await call('batch', { doc: 'B', steps })).j.results[0].data).toBe('B');
    expect((await call('batch', { steps: [{ tool: 'run_script', args: { code: '1', doc: 'B' } }] })).t).toMatch(/doc goes with the batch/);
    expect((await call('batch', { doc: 'B', files: ['/x'], steps })).j).toMatchObject({ code: 'E_ARGS', ran: 'no' });
    expect((await call('documents', { action: 'new', doc: 'B', width: 1, height: 1 })).j).toMatchObject({ code: 'E_ARGS', ran: 'no' });
    expect((await call('configure', { doc: 'B' })).j.error).toMatch(/unknown argument "doc"/);
  });
});
