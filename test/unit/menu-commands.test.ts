import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { isMenuCommand, menuCommandHint } from '../../src/menu-commands.js';
import { menu_command } from '../../src/tools/place.js';

describe('menu_command names', () => {
  it('knows every command the runtime and the tool description use', () => {
    const src = readdirSync('src/runtime').map((f) => readFileSync('src/runtime/' + f, 'utf8')).join('\n');
    const used = [...src.matchAll(/executeMenuCommand\('([^']+)'\)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(3);
    const described = [...menu_command.description.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    for (const c of [...used, ...described, 'Colors7', 'Colors8', 'Colors9', 'Live Pathfinder Trap', 'doc-color-cmyk']) expect(isMenuCommand(c), c).toBe(true);
  });
  it.each([
    ['Expandstyle', 'expandStyle'],
    ['Live Pathfinder Ad', 'Live Pathfinder Add'],
    ['Outline Stroke', 'OffsetPath v22'],
    ['Object > Group', 'group'],
  ])('for %s suggests %s first', (typed, right) => {
    expect(isMenuCommand(typed)).toBe(false);
    expect(menuCommandHint(typed)).toContain('Nearest: ' + JSON.stringify(right));
  });
  it('keeps the trailing space of a real name', () => {
    expect(isMenuCommand('Generate Modal File Menu ')).toBe(true);
  });
  it('only a name off the list carries the hint to the runtime', () => {
    expect(menu_command.step!({ command: 'group' }, {} as any)).toEqual({ cmd: 'menu_command', args: { command: 'group' } });
    expect((menu_command.step!({ command: 'grup' }, {} as any) as any).args.unknown).toMatch(/^Unknown menu command "grup".*Nearest: "group"/);
    expect(menuCommandHint('zzqqxxkkjjww')).not.toContain('Nearest');
  });
});
