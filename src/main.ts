// The MCP server over stdio (started by index.ts once the Node version is checked).
import { rmSync } from 'node:fs';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';
import { refreshInBackground } from './update.js';
import { privateDir } from './private-dir.js';

privateDir(); // S2: ~/.chandelier for the user only, also on Windows
const { server, ctx } = createServer();
const shutdown = () => { ctx.lock?.releaseAll(); ctx.T.stop(); rmSync(ctx.tmp, { recursive: true, force: true }); process.exit(0); };
process.stdin.on('end', shutdown);
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
await server.connect(new StdioServerTransport());
// the daily npm check (src/update.ts): in the background, so status can say when a newer version is out
refreshInBackground();
