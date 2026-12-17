// F1 (pre-1.0): the advisory write lock per document across servers.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { DocLock, docName, lockFromEnv } from '../../src/doclock.js';
import { createServer } from '../../src/server.js';
import { Transport } from '../../src/transport/transport.js';
import { ERROR_CODES, withCode } from '../../src/errors.js';

const dir = () => mkdtempSync(join(tmpdir(), 'aia-lock-'));

describe('document lock', () => {
  it('a lease blocks another process until it ends; the same process is never blocked', async () => {
    let t = 1000;
    const d = dir();
    const a = new DocLock({ dir: d, pid: 111, lease: 500, wait: 0, now: () => t, alive: () => true });
    const b = new DocLock({ dir: d, pid: 222, lease: 500, wait: 0, now: () => t, alive: () => true });
    a.hold('/jobs/poster.ai', 'batch');
    expect(b.holder('/jobs/poster.ai')).toMatchObject({ pid: 111, tool: 'batch', doc: 'poster.ai' });
    expect(a.holder('/jobs/poster.ai')).toBeNull();
    expect(b.holder('/jobs/other.ai')).toBeNull(); // per document
    b.hold('/jobs/poster.ai', 'documents'); // b got there without waiting: a's lease stays
    expect(b.holder('/jobs/poster.ai')).toMatchObject({ pid: 111 });
    t += 600;
    expect(b.holder('/jobs/poster.ai')).toBeNull(); // the lease ended
  });

  it('waits up to `wait`, then names the holder; a dead holder is free', async () => {
    const d = dir();
    const a = new DocLock({ dir: d, pid: 111, lease: 60_000, alive: () => true });
    a.hold('name:Untitled-1', 'run_script');
    const b = new DocLock({ dir: d, pid: 222, wait: 120, alive: () => true });
    const t0 = Date.now();
    expect(await b.acquire('name:Untitled-1', 20)).toMatchObject({ pid: 111 });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(100);
    const c = new DocLock({ dir: d, pid: 333, wait: 1000, alive: (p) => p !== 111 });
    expect(await c.acquire('name:Untitled-1')).toBeNull();
    c.releaseAll(); // also clears leases of processes that are gone
    expect(readdirSync(d)).toEqual([]);
  });

  it('releaseAll drops this process\'s leases; garbage is ignored', () => {
    const d = dir();
    const a = new DocLock({ dir: d, pid: process.pid });
    a.hold('name:A', 'batch');
    writeFileSync(join(d, 'junk.json'), '{');
    a.releaseAll();
    expect(readdirSync(d)).toEqual(['junk.json']);
    expect(docName('name:Poster')).toBe('Poster');
    expect(docName('C:\\jobs\\card.ai')).toBe('card.ai');
  });

  it('settings: off with CHANDELIER_LOCK=0, lease and wait in seconds', () => {
    expect(lockFromEnv({ CHANDELIER_LOCK: '0' })).toBeNull();
    expect(lockFromEnv({ CHANDELIER_LOCK_LEASE: '5', CHANDELIER_LOCK_WAIT: '0' })).toMatchObject({ lease: 5000, wait: 0 });
    expect(lockFromEnv({})).toMatchObject({ lease: 30_000, wait: 10_000 });
  });

  it('E_LOCKED is a refusal: ran no, with a next step', () => {
    expect(ERROR_CODES.E_LOCKED).toMatch(/another Chandelier server/);
    const j = JSON.parse(withCode(JSON.stringify({ error: 'x', code: 'E_LOCKED' })));
    expect(j).toMatchObject({ code: 'E_LOCKED', ran: 'no', next: expect.stringMatching(/wait/) });
  });

  it('two servers on one document: the second write is refused while the first holds it; reads go through', async () => {
    const FAKE = fileURLToPath(new URL('./fake-illustrator.mjs', import.meta.url));
    const d = dir();
    const mk = async (pid: number) => {
      const { server, ctx } = createServer({ transport: new Transport({ command: process.execPath, args: [FAKE] }), lock: new DocLock({ dir: d, pid, wait: 50, alive: () => true }) });
      const [x, y] = InMemoryTransport.createLinkedPair();
      await server.connect(x);
      const c = new Client({ name: 'l', version: '0' });
      await c.connect(y);
      return { c, ctx };
    };
    const one = await mk(901), two = await mk(902);
    await one.c.callTool({ name: 'documents', arguments: { action: 'new', title: 'Shared' } });
    expect(one.ctx.rt.doc).toBeTruthy();
    one.ctx.lock!.releaseAll();
    expect(JSON.parse(((await one.c.callTool({ name: 'create_shape', arguments: { bad: 1 } })).content as any)[0].text).ran).toBe('no');
    expect(new DocLock({ dir: d, pid: 902, alive: () => true }).holder(one.ctx.rt.doc!)).toBeNull(); // a refused call takes no lease
    await one.c.callTool({ name: 'create_shape', arguments: { shape: 'rect', x: 0, y: 0, w: 5, h: 5 } });
    two.ctx.rt.doc = one.ctx.rt.doc; // the second server works in the same document (in reality: it activated it)
    const w = await two.c.callTool({ name: 'create_shape', arguments: { type: 'rect', rect: [0, 0, 10, 10] } });
    expect(w.isError).toBe(true);
    expect(JSON.parse((w.content as any)[0].text)).toMatchObject({ code: 'E_LOCKED', ran: 'no', holder: { pid: 901, tool: 'create_shape' } });
    const code = (r: any) => (r.isError ? JSON.parse(r.content[0].text).code : 'ok');
    expect(code(await two.c.callTool({ name: 'fonts', arguments: { query: 'x' } }))).not.toBe('E_LOCKED'); // reads never wait
    one.ctx.lock!.releaseAll();
    expect(code(await two.c.callTool({ name: 'create_shape', arguments: { type: 'rect', rect: [0, 0, 10, 10] } }))).not.toBe('E_LOCKED');
    await one.c.close(); await two.c.close();
    one.ctx.T.stop(); two.ctx.T.stop();
  });
});
