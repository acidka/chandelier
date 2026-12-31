#!/usr/bin/env node
// R3: `npm run test:live` once per RUNNING Illustrator (CHANDELIER_APP picks each), one after another. First checks that
// the server really talks to that install. Never launches Illustrator: open every version to test first.
//   npm run build && node test/live-versions.mjs [--min 2]     --min: fail when fewer versions are running (default 1)
import { spawnSync } from 'node:child_process';
import { illustrators, realEnv } from '../dist/doctor.js';
import { connect } from './live-lib.mjs';

const i = process.argv.indexOf('--min'), min = i > 0 ? Number(process.argv[i + 1]) : 1;
if (!Number.isInteger(min) || min < 1) { console.error('--min needs a whole number, 1 or more'); process.exit(64); }
const apps = illustrators(realEnv());
console.log(`running: ${apps.map((a) => `${a.version} (${a.path})`).join(', ') || 'none'}`);
const versions = new Set(apps.map((a) => a.version)).size;
if (versions < min) { console.error(`${versions} Illustrator version(s) running, ${min} needed: open them and run this again`); process.exit(1); }

const failed = [];
for (const { path, version } of apps) {
  console.log(`\n=== Illustrator ${version} ===`);
  const { client } = await connect('live-versions', { env: { CHANDELIER_APP: path, CHANDELIER_TRANSPORT: 'bridge' } });
  const r = await client.callTool({ name: 'status', arguments: {} });
  await client.close();
  const got = JSON.parse(r.content[0].text).version;
  // "29.1" in Info.plist, "29.1.0" from the app
  if (!got || !`${got}.`.startsWith(`${version}.`)) { console.error(`FAIL CHANDELIER_APP=${path} (${version}) answered as ${got}`); failed.push(version); continue; }
  const run = spawnSync('npm', ['run', '-s', 'test:live'], { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, CHANDELIER_APP: path, CHANDELIER_TRANSPORT: 'bridge' } });
  if (run.status !== 0) failed.push(version);
}
console.log(failed.length ? `\nFAILED on ${failed.join(', ')}` : `\nall passed on ${apps.map((a) => a.version).join(', ')}`);
process.exit(failed.length ? 1 : 0);
