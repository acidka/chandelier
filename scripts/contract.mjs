#!/usr/bin/env node
// D3: the API contract snapshot (docs/api/contract.json): tools, parameters with type signatures, error codes, panel
// protocol. node scripts/contract.mjs          what this build breaks against the snapshot (exit 1 if anything)
//      node scripts/contract.mjs --write  rewrite the snapshot (on purpose: additions, or a breaking release)
// npm run build first. Unit test `contract` does the same check on every build.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'docs', 'api', 'contract.json');
const { currentContract, breaks } = await import(pathToFileURL(join(ROOT, 'dist', 'contract', 'contract.js')).href);
const now = currentContract();
if (process.argv.includes('--write')) {
  writeFileSync(FILE, JSON.stringify({ _comment: 'D3 API contract snapshot: written by node scripts/contract.mjs --write; unit test contract fails when a build removes, renames or retypes anything here (docs/contract.md).', ...now }, null, 2) + '\n');
  console.log(`docs/api/contract.json: ${Object.keys(now.tools).length} tools, ${now.error_codes.length} error codes`);
} else {
  const b = breaks(JSON.parse(readFileSync(FILE, 'utf8')), now);
  console.log(b.length ? b.join('\n') : 'nothing broken against docs/api/contract.json');
  process.exitCode = b.length ? 1 : 0;
}
