// P2 (pre-1.0): `chandelier-mcp try` — the first-run check from the README. Is Illustrator there (started only with
// --launch), then a small sample card in a new document, built the way an agent builds (one batch: swatches, a
// paragraph style, shapes and text), a preview PNG and a preflight, each step with its time. The document stays open
// for the user to look at. Nothing else is touched. Exit 0 when it all worked.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { rmSync } from 'node:fs';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

const TITLE = 'Chandelier test card';

export const SAMPLE_STEPS = [
  { tool: 'swatches', args: { action: 'add', name: 'Chandelier Navy', color: 'cmyk(100,85,30,25)' } },
  { tool: 'swatches', args: { action: 'add', name: 'Chandelier Gold', color: 'cmyk(0,25,90,0)' } },
  { tool: 'styles', args: { action: 'create', name: 'Card Title', font: 'Arial Bold', size: 13, fill: 'swatch:Chandelier Navy' } },
  { tool: 'create_shape', args: { shape: 'rect', x: 0, y: 0, w: 85, h: 14, fill: 'swatch:Chandelier Navy', name: 'Band' } },
  { tool: 'create_shape', args: { shape: 'ellipse', x: 72, y: 42, w: 8, h: 8, fill: 'swatch:Chandelier Gold', name: 'Dot' } },
  { tool: 'create_text', args: { text: 'Hello from Chandelier', x: 6, y: 30, paragraph_style: 'Card Title', name: 'Title' } },
  { tool: 'create_text', args: { text: 'Made through the Chandelier MCP server.', x: 6, y: 40, size: 6, font: 'Arial', fill: 'gray(70)', name: 'Note' } },
];

const firstText = (r: CallToolResult) => (r.content.find((c) => c.type === 'text') as { text?: string } | undefined)?.text ?? '';

export async function runTry(argv: string[], out: (s: string) => void = (s) => process.stdout.write(s + '\n')): Promise<number> {
  const launch = argv.includes('--launch');
  const unknown = argv.filter((a) => a !== '--launch');
  if (unknown.length) { out(`Unknown option: ${unknown.join(' ')}\nUsage: chandelier-mcp try [--launch]  (makes a small test card in a new Illustrator document)`); return 64; }
  const { createServer, callTool } = await import('./server.js');
  const { ctx } = createServer();
  const tool = (n: string) => ctx.tools.get(n)!;
  const t0 = performance.now();
  const step = async (label: string, name: string, args: Record<string, unknown>): Promise<CallToolResult | null> => {
    const t = performance.now();
    const r = await callTool(tool(name), args, ctx);
    const ms = Math.round(performance.now() - t);
    if (r.isError) { out(`FAIL ${label} (${ms} ms): ${firstText(r).slice(0, 400)}`); return null; }
    out(`ok   ${label} (${ms} ms)`);
    return r;
  };
  try {
    const st = await callTool(tool('status'), launch ? { launch: true } : {}, ctx);
    const s = firstText(st);
    if (st.isError || /"running":false/.test(s)) {
      out(st.isError ? `FAIL Illustrator: ${s.slice(0, 300)}` : 'FAIL Illustrator is not running. Start Adobe Illustrator and run this again, or: npx chandelier-mcp try --launch');
      return 1;
    }
    const v = JSON.parse(s) as { version?: string; latency_ms?: number; server?: string };
    out(`ok   Illustrator ${v.version} answers (${v.latency_ms} ms), Chandelier ${v.server}`);
    if (!await step('new document (85 × 55 mm, CMYK)', 'documents', { action: 'new', width: 85, height: 55, units: 'mm', color: 'cmyk', title: TITLE })) return 1;
    if (!await step('one batch: 2 global swatches, a paragraph style, 2 shapes, 2 texts', 'batch', { steps: SAMPLE_STEPS })) return 1;
    const png = join(tmpdir(), 'chandelier-test-card.png');
    rmSync(png, { force: true });
    if (!await step(`preview → ${png}`, 'preview', { save_to: png, max_px: 600 })) return 1;
    const pf = await step('preflight', 'preflight', {});
    if (!pf) return 1;
    const sum = (JSON.parse(firstText(pf)) as { summary?: { errors: number; warnings: number } }).summary;
    out(`\nDone in ${(Math.round(performance.now() - t0) / 1000).toFixed(1)} s. "${TITLE}" is open in Illustrator (preflight: ${sum?.errors ?? '?'} errors, ${sum?.warnings ?? '?'} warnings).`);
    out('Chandelier works. Close the document without saving when you have looked at it. Next: connect your agent (README, Quick start).');
    return 0;
  } finally {
    ctx.lock?.releaseAll();
    ctx.T.stop();
    rmSync(ctx.tmp, { recursive: true, force: true });
  }
}
