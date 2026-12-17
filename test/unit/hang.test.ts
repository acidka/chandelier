import { fileURLToPath } from 'node:url';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// 0.1 robustness: a call that times out gets a hint from a follow-up ping, and status.last_call says whether the
// last call that could change something finished and what it created.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../../src/server.js';
import { Transport } from '../../src/transport/transport.js';
import { record } from '../../src/ledger.js';

const FAKE = fileURLToPath(new URL('./fake-illustrator.mjs', import.meta.url));
let client: Client, T: Transport;
const call = async (name: string, args: object = {}) => {
  const r: any = await client.callTool({ name, arguments: args });
  return { isError: !!r.isError, text: r.content.map((c: any) => c.text).join(' ') };
};

beforeAll(async () => {
  process.env.CHANDELIER_CALLS_FILE = join(mkdtempSync(join(tmpdir(), 'aia-calls-')), 'calls.json');
  T = new Transport({ command: process.execPath, args: [FAKE], graceMs: 300 });
  const { server } = createServer({ transport: T });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(b);
});
afterAll(async () => { await client.close(); T.stop(); delete process.env.CHANDELIER_CALLS_FILE; });

describe('hangs and the last call', () => {
  it('status.last_call records the last call that could change something', async () => {
    await call('run_script', { code: 'return 1;' });
    await call('find_items', {}); // read-only: does not replace last_call
    const s = JSON.parse((await call('status')).text);
    expect(s.last_call).toMatchObject({ cmd: 'script', finished: true, ok: true, created: [] });
    expect(s.last_call.call).toMatch(/^[0-9a-f]{6}-\d+$/);
  });

  it('a timed-out call says whether Illustrator answers again and what to check', async () => {
    const r = await call('run_script', { code: 'var t = new Date().getTime(); while (new Date().getTime() - t < 5000) {} return 1;', timeout: 1 });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/call #[0-9a-f]{6}-\d+ \(script\)/);
    expect(r.text).toMatch(/answers again|not answering/);
    expect(JSON.parse(r.text).error).toMatch(/status \{call: "[0-9a-f]{6}-\d+"\}/);
  }, 20_000);
});

// issue #5: command receipts
describe('command receipts', () => {
  it('every run_script reply carries its call id and saved; status {call} asks Illustrator whether it finished', async () => {
    const r = JSON.parse((await call('run_script', { code: 'return 2;' })).text);
    expect(r).toMatchObject({ result: 2, call: expect.stringMatching(/^[0-9a-f]{6}-\d+$/) });
    expect(r.saved).toBe(true);
    const s = JSON.parse((await call('status', { call: r.call })).text);
    expect(s).toMatchObject({ call: r.call, status: 'ok', ms: expect.any(Number), illustrator: { cmd: 'script', finished: true, ok: true } });
    expect((await call('status', { call: 'nope-1' })).isError).toBe(true);
  });

  it('a key runs once: the repeat returns the stored reply; a failed call with a key runs again', async () => {
    const code = '$.global.__n = ($.global.__n || 0) + 1; return $.global.__n;';
    const first = JSON.parse((await call('run_script', { code, key: 'job-1' })).text);
    const again = JSON.parse((await call('run_script', { code, key: 'job-1' })).text);
    expect(again).toMatchObject({ already_done: true, key: 'job-1', call: first.call, reply: { result: first.result } });
    const other = JSON.parse((await call('run_script', { code, key: 'job-2' })).text);
    expect(other.result).toBe(first.result + 1);
    expect((await call('run_script', { code: 'throw new Error("boom")', key: 'job-3' })).isError).toBe(true);
    expect(JSON.parse((await call('run_script', { code: 'return "ok"', key: 'job-3' })).text).result).toBe('ok');
    const list = JSON.parse((await call('status', { call: 'list' })).text).calls;
    expect(list.map((c: any) => c.key)).toEqual(['job-3', 'job-3', 'job-2', 'job-1']);
    expect(list[1]).toMatchObject({ status: 'failed', error: expect.stringMatching(/boom/) });
  });

  it('a keyed call whose reply was lost is settled from Illustrator: the repeat does not run it again', async () => {
    const done = JSON.parse((await call('run_script', { code: 'return 7;' })).text); // Illustrator ran it
    // its server died before the reply: the log still says "running", with a pid that is gone
    record({ id: done.call, tool: 'run_script', key: 'lost-1', pid: 2 ** 22 + 4321, started: new Date().toISOString(), status: 'running' });
    const again = JSON.parse((await call('run_script', { code: 'return 8;', key: 'lost-1' })).text);
    expect(again).toMatchObject({ already_done: true, call: done.call, reply: null, note: expect.stringMatching(/never arrived/) });
    // one shape (D3): call, status and Illustrator's ms at the top, as for a call without a key; id kept until 1.0
    expect(JSON.parse((await call('status', { call: done.call })).text)).toMatchObject({ call: done.call, id: done.call, status: 'ok', key: 'lost-1', ms: expect.any(Number) });
  });

  it('a keyed call nobody can account for is refused, not repeated (here the bridge restart took the fake Illustrator)', async () => {
    const code = 'var t = new Date().getTime(); while (new Date().getTime() - t < 3000) {} return 1;';
    expect((await call('run_script', { code, key: 'slow-1', timeout: 1 })).isError).toBe(true);
    const again = await call('run_script', { code, key: 'slow-1' });
    expect(again.isError).toBe(true);
    expect(again.text).toMatch(/may or may not have run[\s\S]*new key/);
  }, 20_000);
});
