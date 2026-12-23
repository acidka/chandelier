// Tab stops and threaded frames (quirk C47): what the runtime writes and refuses, and safe character reads.
import { describe, it, expect } from 'vitest';
import { loadRuntime } from './shim.mjs';

function rt() {
  const { A, ctx, v } = loadRuntime();
  Object.assign(ctx, { TabStopInfo: function () {}, TabStopAlignment: { Left: 'L', Center: 'C', Right: 'R', Decimal: 'D' }, TextType: { POINTTEXT: 'point', AREATEXT: 'area' } });
  const tabs = (list: unknown) => { const pa: any = {}; A.setParaAttrs(pa, v({ tabs: list })); return pa.tabStops.map((t: any) => ({ ...t })); };
  return { A, tabs };
}

describe('tabs', () => {
  it('writes every stop; the decimal character only for decimal stops, "." by default', () => {
    expect(rt().tabs([{ at: 50 }, { at: 90, align: 'decimal', leader: '.' }, { at: 120, align: 'decimal', decimal: ',' }])).toEqual([
      { position: 50, alignment: 'L' }, { position: 90, alignment: 'D', leader: '.', decimalCharacter: '.' }, { position: 120, alignment: 'D', decimalCharacter: ',' }]);
  });
  it.each([[[], /at least one stop/], [[{ align: 'left' }], /needs at/], [[{ at: 9 }, { at: 9 }], /rising order/], [[{ at: 1, align: 'x' }], /align must be/], [[{ at: 1, pos: 2 }], /unknown field "pos"/]])('refuses %j', (list, re) => {
    expect(() => rt().tabs(list)).toThrow(re);
  });
});

describe('characters of a frame', () => {
  const frame = (kind: string, frames: number) => ({ kind, textRanges: 'ranges', characters: 'characters', story: { textFrames: { length: frames } } });
  it('threaded frames are read through characters, others as before', () => {
    const { A } = rt();
    expect(A.chars(frame('area', 2))).toBe('characters');
    expect(A.chars(frame('area', 1))).toBe('ranges');
    expect(A.chars(frame('point', 1))).toBe('ranges');
  });
});
