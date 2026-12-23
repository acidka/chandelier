#!/usr/bin/env node
// Live check of menu_command: how Illustrator rejects an unknown name (C45), our error for it, a real command.
//   npm run build && node test/live-menu-command.mjs
import { connect, assert } from './live-lib.mjs';

const { call, done } = await connect('live-menu-command');
await call('documents', { action: 'new', width: 200, height: 200, units: 'pt', title: 'live-menu-command' });
await call('create_shape', { items: [{ x: 10, y: 10, w: 40, h: 40, name: 'H1' }, { x: 60, y: 10, w: 40, h: 40, name: 'H2' }] });
// quirk C45: a wrong name fails with the "transient" MRAP error
await call('run_script', { code: 'try { app.executeMenuCommand("grup"); return "silent"; } catch (e) { return "threw " + e.message; }' }, { check: (v) => assert(/^threw .*MRAP/.test(v.result), 'unknown name: ' + v.result) });
await call('menu_command', { command: 'grup', refs: ['name:H1', 'name:H2'] }, { expectError: true, check: (v) => assert(v.code === 'E_ARGS' && /Nearest: "group"/.test(v.error), 'error: ' + v) });
await call('batch', { steps: [{ tool: 'menu_command', args: { command: 'Outline Stroke' } }] }, { expectError: true, check: (v) => assert(/OffsetPath v22/.test(v), 'batch error: ' + v) });
await call('menu_command', { command: 'group', refs: ['name:H1', 'name:H2'] }, { check: (v) => assert(v.count === 1 && v.items[0].type === 'group', 'grouped') });
await call('documents', { action: 'close', discard: true });
process.exit(await done() ? 1 : 0);
