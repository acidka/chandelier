// Small fixes 2026-11-27: F20 bilinear create_path map, F49 region boxes in the scene summary, font-not-found suggestions.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { bilinearMap } from '../../src/fitcurve.js';
import { rectify } from '../../src/scene/rectify.js';
import { create_path } from '../../src/tools/create_path.js';
import { analyze } from '../../src/scene/analyze.js';
import { summary } from '../../src/scene/summary.js';
import { loadRuntime } from './shim.mjs';
import { paint, rect, type RGB } from './scene-fixtures.js';

describe('F20 create_path {map: {bilinear}}', () => {
  const face = [[100, 50], [400, 80], [380, 300], [120, 260]];
  it('inverts the scene\'s bilinear rectify: a source point lands where the scene put it', () => {
    const src = { w: 500, h: 400, rgb: new Uint8Array(500 * 400 * 3) };
    const r = rectify(src, { map: face, bilinear: true, maxPx: 300 });
    const { w, h } = r.img, m = bilinearMap(face, [[0, 0], [w, 0], [w, h], [0, h]]);
    for (const [x, y] of [[10, 10], [150, 90], [w - 5, h - 7], [w / 2, h / 3]]) {
      const back = m(r.toSource(x, y));
      expect(back[0]).toBeCloseTo(x, 6); expect(back[1]).toBeCloseTo(y, 6);
    }
  });
  it('create_path takes bilinear in map', () => {
    const st = create_path.step!({ fit: [[100, 50], [400, 80]], map: { from: face, to: [[0, 0], [300, 0], [300, 200], [0, 200]], bilinear: true } } as any, {} as any) as any;
    expect(st.args.d).toMatch(/^M\s*0[ ,]+0/);
    expect(st.args.map).toBeUndefined();
  });
});

describe('F49 scene summary has a where column', () => {
  it('each row gives the region box in analyzed px', () => {
    const BG: RGB = [240, 230, 210];
    const s = analyze(paint(200, 100, [rect(20, 30, 40, 20, [40, 90, 170])], { bg: BG, noise: 1 }), { image: 'x', colors: 16, minDe: 6, detail: 'normal', maxPx: 1000 }, { dir: '/tmp', path: 'x' });
    const text = summary(s);
    expect(text).toMatch(/ where /);
    expect(text.split('\n').some((l) => /^r\d+ .* 2[01],3[01] (39|40|41)x(19|20|21) /.test(l))).toBe(true);
  });
});

describe('fonts: not found names close installed faces', () => {
  it('"Myriad Pro Bold" with only Myriad Variable Concept installed suggests it', () => {
    const { ctx, dispatch } = loadRuntime();
    const fonts = [{ name: 'MyriadVariableConcept-Bold', family: 'Myriad Variable Concept', style: 'Bold' }, { name: 'ArialMT', family: 'Arial', style: 'Regular' }];
    ctx.app.textFonts = vm.runInContext('(function (l) { var a = l.slice(0); a.getByName = function (n) { for (var i = 0; i < a.length; i++) if (a[i].name === n) return a[i]; throw new Error("no"); }; return a; })', ctx)(vm.runInContext(JSON.stringify(fonts), ctx));
    const env = dispatch({ cmd: 'script', args: { code: 'AIA.font("Myriad Pro Bold")' } });
    const msg = JSON.stringify(env);
    expect(msg).toMatch(/Font not found/);
    expect(msg).toMatch(/MyriadVariableConcept-Bold/);
  });
});

describe('a font whose PostScript name scripts cannot read (C37)', () => {
  // as on Illustrator 31: .name throws, .family and .style read, getByName throws for every name
  const setup = () => {
    const { ctx } = loadRuntime();
    vm.runInContext(`(function () {
      var bad = function (st) { return Object.defineProperty({ family: 'MiSans VF', style: st }, 'name', { get: function () { throw new Error('GFKU'); } }); };
      app.textFonts = [bad('Bold'), bad('Normal'), { name: 'MiSansVF', family: 'MiSans VF', style: 'Regular' }];
      app.textFonts.getByName = function () { throw new Error('GFKU'); };
    })()`, ctx);
    return (code: string) => vm.runInContext(code, ctx);
  };
  it('is reported as "Family Style"', () => {
    const run = setup();
    expect(run('AIA.fontName(app.textFonts[0])')).toBe('MiSans VF Bold');
    expect(run('AIA.fontName(app.textFonts[2])')).toBe('MiSansVF');
  });
  it('counts as installed, so preflight has no false missing_font', () => {
    const run = setup();
    run('AIA.warnings = []; AIA.fontCacheList = null');
    expect(run('AIA.fontByName("MiSans VF Bold") === app.textFonts[0]')).toBe(true);
    expect(run('AIA.fontByName("MiSansVF") === app.textFonts[2]')).toBe(true);
    expect(run('AIA.fontByName("MiSans VF Black")')).toBe(null);
    expect(run('AIA.skippedFonts')).toBe(null);
  });
  it('can be chosen by family and style without a warning; the family alone is its Regular', () => {
    const run = setup();
    run('AIA.warnings = []; AIA.fontCacheList = null');
    expect(run('AIA.font("MiSans VF") === app.textFonts[2]')).toBe(true);
    expect(run('AIA.font("MiSans VF Bold") === app.textFonts[0]')).toBe(true);
    expect(run('AIA.warnings.length')).toBe(0);
    expect(run('AIA.cmd.fonts({ resolve: "MiSans VF Normal" }).name')).toBe('MiSans VF Normal');
  });
});

describe('startupPreset on localised Illustrator (C50)', () => {
  it('picks Print via getPresetFileOfType regardless of locale', () => {
    const { ctx } = loadRuntime();
    vm.runInContext(`(function () {
      globalThis.DocumentPresetType = { Print: 1 };
      app.startupPresetsList = ['胶片和视频', 'Web', '打印'];
      app.getPresetFileOfType = function (t) { return t === 1 ? { name: encodeURI('打印.ai') } : null; };
    })()`, ctx);
    expect(vm.runInContext('AIA.startupPreset()', ctx)).toBe('打印');
  });
  it('falls back to localised Print names when getPresetFileOfType is absent or NFD-mismatched', () => {
    const { ctx } = loadRuntime();
    vm.runInContext(`(function () {
      app.startupPresetsList = ['胶片和视频', '打印', 'Web'];
      app.getPresetFileOfType = function () { throw new Error('no'); };
    })()`, ctx);
    expect(vm.runInContext('AIA.startupPreset()', ctx)).toBe('打印');
    vm.runInContext(`app.startupPresetsList = ['フィルムとビデオ', 'プリント'];`, ctx);
    expect(vm.runInContext('AIA.startupPreset()', ctx)).toBe('プリント');
    vm.runInContext(`app.startupPresetsList = ['필름 및 비디오', '인쇄'];`, ctx);
    expect(vm.runInContext('AIA.startupPreset()', ctx)).toBe('인쇄');
  });
});
