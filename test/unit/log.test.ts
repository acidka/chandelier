// Phase 5 / O3: CHANDELIER_LOG_FILE gets one JSON line per tool call (the server reads the setting when it loads):
// facts for a bug report, never arguments or document text.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

describe('debug log', () => {
  it('writes tool, action, ms, ok and reply size per call', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'aia-log-')), 'calls.log');
    process.env.CHANDELIER_LOG_FILE = file;
    const { createServer } = await import('../../src/server.js');
    const { server } = createServer();
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const client = new Client({ name: 'log', version: '0' });
    await client.connect(b);
    await client.callTool({ name: 'configure', arguments: { units: 'mm' } });
    await client.callTool({ name: 'documents', arguments: { action: 'open', path: join(tmpdir(), 'no-such-file.ai') } }); // fails inside the server
    await client.close();
    delete process.env.CHANDELIER_LOG_FILE;
    const lines = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ tool: 'configure', ok: true, reply: 'brief' });
    expect(lines[0].chars).toBeGreaterThan(20);
    expect(typeof lines[0].ms).toBe('number');
    expect(lines[1]).toMatchObject({ tool: 'documents', action: 'open', ok: false, code: expect.stringMatching(/^E_/), ran: 'no', transport: 'bridge', pid: process.pid });
    expect(lines[1].error).toBeUndefined(); // the message can quote names: only in debug mode
    expect(JSON.stringify(lines)).not.toContain('no-such-file');
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it('debug mode adds the error text; a call id is picked up from the reply', async () => {
    const { logEntry } = await import('../../src/server.js');
    const m = { ms: 1, chars: 10, images: 0, reply: 'brief', transport: 'bridge' };
    const err = { isError: true, content: [{ type: 'text' as const, text: '{"error":"No item \\"Logo\\"","code":"E_REF_NOT_FOUND","ran":"no"}' }] };
    expect(logEntry('get_items', { refs: 'name:Logo' }, err, m, false)).not.toHaveProperty('error');
    expect(logEntry('get_items', {}, err, m, true).error).toMatch(/Logo/);
    expect(logEntry('run_script', { code: 'secret' }, { content: [{ type: 'text', text: '{"result":1,"call":"3b3c11-7"}' }] }, m)).toMatchObject({ call: '3b3c11-7', ok: true });
    expect(JSON.stringify(logEntry('run_script', { code: 'secret' }, { content: [{ type: 'text', text: '{}' }] }, m))).not.toContain('secret');
  });
});
