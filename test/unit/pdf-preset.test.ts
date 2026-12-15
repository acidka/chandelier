// Issue #5 A4a: PDF export on a localized Illustrator (no "[PDF/X-4:2008]") failed with error 129.
import { describe, it, expect } from 'vitest';
import { choosePreset } from '../../src/tools/export.js';

const EN = ['[Illustrator Default]', '[High Quality Print]', '[PDF/X-1a:2001]', '[PDF/X-4:2008]'];
const ZH = ['[Illustrator 默认值]', '[高质量打印]', '[PDF/X-1a:2001]', '[PDF/X-4:2008 (日本)]'];

describe('choosePreset', () => {
  it('English install: the default', () => expect(choosePreset(undefined, EN)).toEqual({ preset: '[PDF/X-4:2008]' }));
  it('localized install: the installed X-4 preset, with a warning', () => {
    const r = choosePreset(undefined, ZH);
    expect(r.preset).toBe('[PDF/X-4:2008 (日本)]');
    expect(r.warning).toMatch(/localized/);
  });
  it('no X-4 preset: Illustrator default, says so', () => {
    const r = choosePreset(undefined, ['[Illustrator 默认值]']);
    expect(r.preset).toBe('');
    expect(r.warning).toMatch(/not PDF\/X/);
  });
  it('a named preset must be installed; the error lists them', () => {
    expect(choosePreset('[High Quality Print]', EN)).toEqual({ preset: '[High Quality Print]' });
    expect(choosePreset('[High Quality Print]', ZH).error).toMatch(/not installed.*高质量打印/);
    expect(choosePreset('', ZH)).toEqual({ preset: '' });
  });
  it('unknown list (older runtime): as before', () => expect(choosePreset(undefined, null)).toEqual({ preset: '[PDF/X-4:2008]' }));
});
