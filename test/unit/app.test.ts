// 0.10: preview as an MCP App (SEP-1865): the view's address only for clients that render apps, show:"user" moves the
// images out of the model's content, and the view itself.
import { describe, it, expect } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../../src/server.js';
import { Transport } from '../../src/transport/transport.js';
import { APP_EXT, APP_MIME, PREVIEW_APP, PREVIEW_HTML, forApp } from '../../src/app.js';

async function connect(apps: boolean) {
  const { server } = createServer({ transport: new Transport({ command: process.execPath, args: ['-e', ''] }) });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: 't', version: '0' }, { capabilities: apps ? { extensions: { [APP_EXT]: { mimeTypes: [APP_MIME] } } } as never : {} });
  await client.connect(b);
  return client;
}

describe('preview as an MCP App', () => {
  it('declares the view only to clients that render apps, and serves it', async () => {
    const withApps = await connect(true), without = await connect(false);
    const meta = async (c: Client) => (await c.listTools()).tools.find((t) => t.name === 'preview')?._meta;
    expect(await meta(withApps)).toEqual({ ui: { resourceUri: PREVIEW_APP } });
    expect(await meta(without)).toBeUndefined();
    const r = await withApps.readResource({ uri: PREVIEW_APP });
    expect(r.contents[0]).toMatchObject({ mimeType: APP_MIME });
    expect((r.contents[0] as { text: string }).text).toBe(PREVIEW_HTML);
    await withApps.close(); await without.close();
  });

  it('show:"user" moves images to structuredContent only where apps render', () => {
    const r = { content: [{ type: 'text' as const, text: '{"doc":"a.ai"}' }, { type: 'image' as const, data: 'AAAA', mimeType: 'image/png' }] };
    const moved = forApp(r, 'user', true);
    expect(moved.content.some((c) => c.type === 'image')).toBe(false);
    expect(moved.content.at(-1)).toMatchObject({ type: 'text', text: expect.stringMatching(/shown to the user/) });
    expect(moved.structuredContent).toEqual({ images: [{ data: 'AAAA', mimeType: 'image/png' }] });
    expect(forApp(r, 'user', false)).toBe(r);
    expect(forApp(r, undefined, true)).toBe(r);
    expect(forApp({ ...r, isError: true }, 'user', true).content).toHaveLength(2);
  });

  it('the view speaks the MCP Apps handshake and needs no network', () => {
    for (const m of ['ui/initialize', 'ui/notifications/initialized', 'ui/notifications/tool-result', 'ui/notifications/tool-input', 'ui/notifications/size-changed', 'tools/call', 'ui/message'])
      expect(PREVIEW_HTML).toContain(`'${m}'`);
    expect(PREVIEW_HTML).not.toMatch(/https?:\/\/|<script src|<link /);
  });
});
