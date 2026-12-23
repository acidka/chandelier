// Which one-line texts count as the lines of one text (A.stacks): what is joined, what is left alone.
import { describe, it, expect } from 'vitest';
import { loadRuntime } from './shim.mjs';

type L = { t: string; x: number; y: number; w?: number; size?: number; font?: string; just?: string; layer?: string };
function stacks(lines: L[]) {
  const { A, ctx, v } = loadRuntime();
  Object.assign(ctx, { TextType: { POINTTEXT: 'point', AREATEXT: 'area' } });
  A.layerOf = () => ({ locked: false }); A.colorStr = (c: unknown) => String(c); A.doc = () => ({ artboards: [{ artboardRect: [0, 0, 600, -400] }] });
  const frames = lines.map((l, i) => {
    const w = l.w ?? l.t.length * 5, size = l.size ?? 10;
    return { uuid: String(i), kind: 'point', contents: l.t, matrix: { mValueB: 0 }, anchor: [l.x, -l.y], geometricBounds: [l.x, -l.y + size, l.x + w, -l.y - 2], parent: { typename: 'Layer', name: l.layer ?? 'A' },
      textRanges: [{ characterAttributes: { size, textFont: { name: l.font ?? 'Arial' }, fillColor: 'k' } }], paragraphs: [{ paragraphAttributes: { justification: l.just ?? 'LEFT' } }] };
  });
  return A.stacks(v(frames)).map((s: any) => s.edge + ':' + s.frames.map((f: any) => f.uuid).join(''));
}
const col = (x: number, texts: string[], dy = 13, more: Partial<L> = {}) => texts.map((t, i) => ({ t, x, y: 50 + i * dy, ...more }));

describe('stacks', () => {
  it('lines at one line distance, in any order', () => {
    const p = col(20, ['one line', 'two lines', 'three']);
    expect(stacks([p[2], p[0], p[1]])).toEqual(['anchor:120']);
  });
  it('centred lines with computed x', () => {
    expect(stacks([{ t: 'Grand opening', x: 20, y: 50, w: 100 }, { t: 'on Saturday', x: 40, y: 63, w: 60 }])).toEqual(['center:01']);
  });
  it('two columns side by side are two texts', () => {
    expect(stacks([...col(20, ['aaaa', 'bbbb']), ...col(200, ['cccc', 'dddd'])]).sort()).toEqual(['anchor:01', 'anchor:23']);
  });
  it('not: labels far apart, another font, size or layer, a table, figures, uneven gaps', () => {
    expect(stacks(col(20, ['Kitchen', 'Garden'], 30))).toEqual([]);
    expect(stacks([{ t: 'Heading', x: 20, y: 50, font: 'Bold' }, { t: 'Body text', x: 20, y: 63 }])).toEqual([]);
    expect(stacks([{ t: 'Heading', x: 20, y: 50, size: 12 }, { t: 'Body text', x: 20, y: 63 }])).toEqual([]);
    expect(stacks([{ t: 'aaaa', x: 20, y: 50, layer: 'B' }, { t: 'bbbb', x: 20, y: 63 }])).toEqual([]);
    expect(stacks([20, 120, 220].flatMap((x) => col(x, ['Paper', 'Colour', 'Price'])))).toEqual([]);
    expect(stacks(col(20, ['12.50', '103.20', '8.00']))).toEqual([]);
    expect(stacks([{ t: 'aaaa', x: 20, y: 50 }, { t: 'bbbb', x: 20, y: 62 }, { t: 'cccc', x: 20, y: 79 }])).toEqual(['anchor:01']);
  });
});
