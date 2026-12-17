#!/usr/bin/env node
// R4 (pre-1.0): keep the last release's panel side and server side of the panel protocol in test/fixtures/compat/,
// so unit test `compat` runs an old panel against this server and this panel against an old server, offline in CI.
// Usage: node scripts/compat-snapshot.mjs [version]   (default: the npm `latest`); run after each release.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = process.argv[2] || execFileSync('npm', ['view', 'chandelier-mcp', 'version'], { encoding: 'utf8', shell: process.platform === 'win32' }).trim();
const tmp = mkdtempSync(join(tmpdir(), 'aia-compat-'));
execFileSync('npm', ['pack', `chandelier-mcp@${version}`, '--silent'], { cwd: tmp, shell: process.platform === 'win32' });
execFileSync('tar', ['xzf', `chandelier-mcp-${version}.tgz`], { cwd: tmp });
const src = join(tmp, 'package', 'dist');
const out = join(ROOT, 'test', 'fixtures', 'compat');
// without the source-map comment: the .map files aren't kept
const copy = (from, to) => writeFileSync(to, readFileSync(from, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'transport'), { recursive: true });
// the server side: the panel transport and what it imports (no runtime, no tools)
for (const f of ['transport/panel.js', 'transport/transport.js', 'transport/ascii.js', 'transport/errors.js', 'platform.js', 'paths.js']) copy(join(src, f), join(out, f));
// the panel side: plain Node (CommonJS), so it keeps its own extension
copy(join(src, 'cep', 'panel-core.js'), join(out, 'panel-core.cjs'));
writeFileSync(join(out, 'package.json'), JSON.stringify({ type: 'module', private: true, chandelier: version }, null, 2) + '\n');
rmSync(tmp, { recursive: true, force: true });
console.log(`test/fixtures/compat: chandelier-mcp ${version} (${readdirSync(out).length} entries)`);
