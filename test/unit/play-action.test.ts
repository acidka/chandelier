// One-step actions (quirk C48): the .aia text Illustrator loads, and that the set is unloaded even when playing fails.
import { describe, it, expect } from 'vitest';
import { loadRuntime } from './shim.mjs';

function rt(fail = false) {
  const { A, ctx, v } = loadRuntime();
  const log: string[] = []; let text = '';
  Object.assign(ctx, {
    Folder: { temp: { fsName: '/t', toString: () => '/t' } },
    File: function (this: any) { this.open = () => true; this.write = (t: string) => { text = t; }; this.close = () => {}; this.remove = () => { log.push('remove'); }; },
  });
  Object.assign(ctx.app, { loadAction: () => log.push('load'), unloadAction: () => log.push('unload'), doScript: (a: string, s: string) => { log.push(`play ${s}/${a}`); if (fail) throw new Error('no'); } });
  return { A, v, log, text: () => text };
}

describe('playAction', () => {
  it('writes one step with its parameters and no dialog', () => {
    const r = rt();
    r.A.playAction('ai_plugin_x', 'Step', r.v([[1, 'integer', 7], [2, 'unit real', 50, 592], [3, 'enumerated', 0, 'Page']]));
    expect(r.text()).toContain('/internalName (ai_plugin_x)\n/localizedName [ 4 53746570 ]');
    expect(r.text()).toContain('/showDialog 0\n/parameterCount 3');
    expect(r.text()).toContain('/key 1\n/showInPalette 4294967295\n/type (integer)\n/value 7\n}');
    expect(r.text()).toContain('/type (unit real)\n/value 50.0000\n/unit 592\n}');
    expect(r.text()).toContain('/type (enumerated)\n/name [ 4 50616765 ]\n/value 0\n}');
    expect(r.log).toEqual(['unload', 'load', 'play chandelier-step/step', 'unload', 'remove']);
  });
  it('cleans up when playing fails', () => {
    const r = rt(true);
    expect(() => r.A.playAction('ai_plugin_x', 'Step', r.v([]))).toThrow('no');
    expect(r.log.slice(-2)).toEqual(['unload', 'remove']);
  });
});
