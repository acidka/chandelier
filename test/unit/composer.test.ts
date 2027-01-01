// The composer for complex scripts (quirk C55): Arabic, Hebrew and Indic text gets the world-ready one.
import { describe, it, expect } from 'vitest';
import { loadRuntime } from './shim.mjs';

describe('composer', () => {
  const setup = () => {
    const { A, ctx } = loadRuntime();
    (ctx as any).ComposerEngineType = { optycaComposer: 'world', latinCJKComposer: 'latin' };
    const pa = (engine: string) => ({ paragraphAttributes: { composerEngine: engine, spaceAfter: 0 } });
    return { A, range: (engine = 'latin') => ({ ...pa(engine), paragraphs: [pa(engine)] }) };
  };
  it.each([['\u0939\u093F\u0928\u094D\u0926\u0940', 'world'], ['abc \u0627\u0644', 'world'], ['\u05E9\u05DC\u05D5\u05DD', 'world'], ['\uFEFBx', 'world'], ['Chandelier \u043B\u044E\u0441\u0442\u0440\u0430 \u4E2D\u6587 \uFEFF', 'latin'], ['', 'latin']])('auto: %s', (text, want) => {
    const { A, range } = setup(), r = range();
    A.composer(r, text);
    expect(r.paragraphAttributes.composerEngine).toBe(want);
  });
  it('the given one wins; latin sticks where Illustrator ignored it; an unknown one is refused', () => {
    const { A, range } = setup(), a = range(), b = range('world');
    A.composer(a, 'abc', 'world');
    expect(a.paragraphAttributes.composerEngine).toBe('world');
    A.composer(b, '\u0627', 'latin');
    expect(b.paragraphs[0].paragraphAttributes).toEqual({ composerEngine: 'latin', spaceAfter: 0.01 });
    expect(() => A.composer(a, 'abc', 'optyca')).toThrow(/auto, world or latin/);
  });
});
