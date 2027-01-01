// Regression tests for .ai save ICC-profile preservation and paragraph default-attribute reset.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { loadRuntime } from './shim.mjs';

describe('.ai save preserves ICC profile and save settings', () => {
  function setupSave(opts: { fsName?: string; exists?: boolean; menuSucceeds?: boolean; saved?: boolean } = {}) {
    const rt = loadRuntime();
    const { ctx, doc } = rt;
    const calls: string[] = [];
    let lastSaveOpts: any = null;
    const fsName = opts.fsName ?? '/tmp/poster.ai';
    (ctx as any).File = function (p: string) {
      this.fsName = p;
      this.exists = opts.exists !== false;
    };
    (ctx as any).IllustratorSaveOptions = function () {};
    (ctx as any).SaveOptions = { SAVECHANGES: 'SAVECHANGES', DONOTSAVECHANGES: 'DONOTSAVECHANGES' };
    (doc as any).path = '/tmp';
    (doc as any).fullName = { fsName };
    (doc as any).saved = opts.saved ?? false;
    (doc as any).activate = () => { calls.push('activate:' + doc.name); (ctx.app as any).activeDocument = doc; };
    (doc as any).save = () => { calls.push('doc.save'); (doc as any).saved = true; };
    (doc as any).saveAs = (_f: any, o: any) => { calls.push('doc.saveAs'); lastSaveOpts = o; (doc as any).saved = true; };
    (doc as any).close = (mode: string) => { calls.push('doc.close:' + mode); };
    (ctx.app as any).executeMenuCommand = (cmd: string) => {
      calls.push('menu:' + cmd);
      if (opts.menuSucceeds !== false) (doc as any).saved = true;
    };
    return { ...rt, calls, getSaveOpts: () => lastSaveOpts };
  }

  it('save_as .ai sets embedICCProfile = true', () => {
    const { dispatch, calls, getSaveOpts } = setupSave();
    const env = dispatch({ cmd: 'documents', args: { action: 'save', path: '/tmp/out.ai', format: 'ai' } });
    expect(env).toMatchObject({ ok: true });
    expect(calls).toEqual(['doc.saveAs']);
    expect(getSaveOpts()).toMatchObject({ pdfCompatible: true, embedICCProfile: true });
  });

  it('in-place save of .ai uses menu "save" instead of doc.save()', () => {
    const { dispatch, calls } = setupSave();
    const env = dispatch({ cmd: 'documents', args: { action: 'save' } });
    expect(env).toMatchObject({ ok: true });
    expect(calls).toEqual(['menu:save']);
    expect(env.data.saved).toBe(true);
  });

  it('in-place save of non-.ai still uses doc.save()', () => {
    const { dispatch, calls } = setupSave({ fsName: '/tmp/poster.pdf' });
    const env = dispatch({ cmd: 'documents', args: { action: 'save' } });
    expect(env).toMatchObject({ ok: true });
    expect(calls).toEqual(['doc.save']);
  });

  it('in-place save of .ai fails without calling menu when file is missing on disk', () => {
    const { dispatch, calls } = setupSave({ exists: false });
    const env = dispatch({ cmd: 'documents', args: { action: 'save' } });
    expect(env.ok).toBe(false);
    expect(env.error).toMatch(/no longer exists/i);
    expect(calls).toEqual([]);
  });

  it('in-place save of .ai fails when doc stays unsaved after menu command', () => {
    const { dispatch, calls } = setupSave({ menuSucceeds: false });
    const env = dispatch({ cmd: 'documents', args: { action: 'save' } });
    expect(env.ok).toBe(false);
    expect(env.error).toMatch(/Save did not complete/i);
    expect(calls).toEqual(['menu:save']);
  });

  it('close {save: true} on unsaved .ai saves via menu then closes with DONOTSAVECHANGES', () => {
    const { dispatch, calls } = setupSave({ saved: false });
    const env = dispatch({ cmd: 'documents', args: { action: 'close', save: true } });
    expect(env).toMatchObject({ ok: true });
    expect(calls).toEqual(['menu:save', 'doc.close:DONOTSAVECHANGES']);
  });

  it('close {save: true} on unsaved .ai does not close if save fails', () => {
    const { dispatch, calls } = setupSave({ saved: false, menuSucceeds: false });
    const env = dispatch({ cmd: 'documents', args: { action: 'close', save: true } });
    expect(env.ok).toBe(false);
    expect(calls).toEqual(['menu:save']);
  });

  it('save_as .svg sets SVGDocumentEncoding.UTF8', () => {
    const { ctx, doc, dispatch } = setupSave();
    let svgOpts: any = null;
    (ctx as any).ExportOptionsSVG = function () {};
    (ctx as any).SVGFontType = { OUTLINEFONT: 'OUTLINEFONT' };
    (ctx as any).SVGDocumentEncoding = { UTF8: 'UTF8', ASCII: 'ASCII' };
    (ctx as any).ExportType = { SVG: 'SVG' };
    (doc as any).exportFile = (_f: any, _t: any, o: any) => { svgOpts = o; };
    const env = dispatch({ cmd: 'documents', args: { action: 'save', path: '/tmp/out.svg', format: 'svg' } });
    expect(env).toMatchObject({ ok: true });
    expect(svgOpts).toMatchObject({ embedRasterImages: true, fontType: 'OUTLINEFONT', documentEncoding: 'UTF8' });
  });
});

describe('multi-stop gradient creation with live-sorted gradientStops (quirk C53)', () => {
  const c = (k: number, at?: number, midpoint?: number) => ({ color: `cmyk(0,${k},0,0)`, at, midpoint });
  it.each([
    ['places 4 stops without index shifting', [c(0, 0, 40), c(50, 22, 60), c(80, 72, 55), c(81, 100)], [0, 22, 72, 100], [0, 50, 80, 81], [40, 60, 55, 50]],
    ['keeps the order of a hard edge (two stops at one place)', [c(10, 0), c(20, 50), c(30, 50), c(40, 100)], [0, 50, 50, 100], [10, 20, 30, 40], [50, 50, 50, 50]],
    ['keeps a last stop below 100', [c(10, 20), c(20, 40), c(30, 80)], [20, 40, 80], [10, 20, 30], [50, 50, 50]],
  ])('%s', (_name, stops, at, magenta, mid) => {
    const rt = loadRuntime();
    // ExtendScript's sort isn't stable (29.1: 20 equal items come back as 1..19, 0)
    vm.runInContext('var nativeSort = Array.prototype.sort; Array.prototype.sort = function (f) { this.reverse(); return nativeSort.call(this, f); };', rt.ctx as any);
    const { ctx, doc, dispatch } = rt;
    (ctx as any).GradientType = { LINEAR: 'LINEAR', RADIAL: 'RADIAL' };
    const gradients: any[] = [];
    const swatches: any[] = [];
    // Live-sorted GradientStops collection: re-sorts whenever rampPoint changes, and add() inserts at 100.
    function makeStops() {
      const list: any = [];
      const sort = () => list.sort((a: any, b: any) => a._rp - b._rp);
      const mk = (rp: number) => {
        const stop: any = {
          _rp: rp, color: null, opacity: 100, midPoint: 50,
          get rampPoint() { return this._rp; },
          set rampPoint(v: number) { this._rp = v; sort(); },
          remove() { const k = list.indexOf(this); if (k >= 0) list.splice(k, 1); },
        };
        list.push(stop);
        sort();
        return stop;
      };
      mk(0);
      mk(100);
      list.add = () => { list[list.length - 1]._rp = 100; return mk(99.9); }; // measured on 29.1: the last stop goes back to 100
      return list;
    }
    (doc as any).gradients = Object.assign(gradients, {
      getByName: (n: string) => { const g = gradients.find((x) => x.name === n); if (!g) throw new Error('no'); return g; },
      add: () => {
        const g: any = { name: '', type: 'LINEAR', gradientStops: makeStops(), remove() {} };
        gradients.push(g);
        swatches.push({ name: '', get color() { return { typename: 'GradientColor', gradient: g }; } });
        return g;
      },
    });
    (doc as any).swatches = Object.assign(swatches, {
      getByName: (n: string) => {
        const g = gradients.find((x) => x.name === n);
        if (!g) throw new Error('no');
        return { name: g.name, color: { typename: 'GradientColor', gradient: g } };
      },
    });
    (doc as any).swatchGroups = [];

    const env = dispatch({
      cmd: 'swatches',
      args: {
        action: 'add',
        kind: 'gradient',
        name: 'Sunset',
        type: 'radial',
        stops,
      },
    });
    expect(env).toMatchObject({ ok: true });
    const g = gradients[0];
    expect(g.gradientStops.map((s: any) => s.rampPoint)).toEqual(at);
    expect(g.gradientStops.map((s: any) => s.midPoint)).toEqual(mid);
    expect(g.gradientStops.map((s: any) => Math.round(s.color.magenta))).toEqual(magenta);
  });
});

describe('paragraph default-attribute reset workaround', () => {
  // Simulates Illustrator's quirk: any write that would leave all paragraph attributes at default is silently ignored.
  function makePara(init: { justification: string; spaceBefore: number; spaceAfter: number }) {
    let state = { ...init };
    const isAllDefault = (s: typeof state) => s.justification === 'LEFT' && s.spaceBefore === 0 && s.spaceAfter === 0;
    const pa: any = {
      get justification() { return state.justification; },
      set justification(v: string) { const next = { ...state, justification: v }; if (!isAllDefault(next)) state = next; },
      get spaceBefore() { return state.spaceBefore; },
      set spaceBefore(v: number) { const next = { ...state, spaceBefore: v }; if (!isAllDefault(next)) state = next; },
      get spaceAfter() { return state.spaceAfter; },
      set spaceAfter(v: number) { const next = { ...state, spaceAfter: v }; if (!isAllDefault(next)) state = next; },
    };
    return { paragraphAttributes: pa };
  }

  function setupText() {
    const rt = loadRuntime();
    (rt.ctx as any).Justification = {
      LEFT: 'LEFT', CENTER: 'CENTER', RIGHT: 'RIGHT',
      FULLJUSTIFYLASTLINELEFT: 'FULLJUSTIFYLASTLINELEFT', FULLJUSTIFY: 'FULLJUSTIFY',
    };
    return rt;
  }

  it('align: "left" on centered text nudges spaceAfter to 0.01 so left alignment sticks', () => {
    const { A, v } = setupText();
    const p = makePara({ justification: 'CENTER', spaceBefore: 0, spaceAfter: 0 });
    const r = { paragraphAttributes: p.paragraphAttributes, paragraphs: [p] };
    A.paraStyle(r, v({ align: 'left' }));
    expect(p.paragraphAttributes.justification).toBe('LEFT');
    expect(p.paragraphAttributes.spaceAfter).toBe(0.01);
  });

  it('align: "left" on centered text with existing spacing keeps that spacing', () => {
    const { A, v } = setupText();
    const p = makePara({ justification: 'CENTER', spaceBefore: 0, spaceAfter: 9 });
    const r = { paragraphAttributes: p.paragraphAttributes, paragraphs: [p] };
    A.paraStyle(r, v({ align: 'left' }));
    expect(p.paragraphAttributes.justification).toBe('LEFT');
    expect(p.paragraphAttributes.spaceAfter).toBe(9);
  });

  it('resetting space_before and space_after to 0 nudges spaceAfter to 0.01 so spaceBefore resets', () => {
    const { A, v } = setupText();
    const p = makePara({ justification: 'LEFT', spaceBefore: 5, spaceAfter: 9 });
    const r = { paragraphAttributes: p.paragraphAttributes, paragraphs: [p] };
    A.paraStyle(r, v({ space_before: 0, space_after: 0 }));
    expect(p.paragraphAttributes.spaceBefore).toBe(0);
    expect(p.paragraphAttributes.spaceAfter).toBe(0.01);
  });
});
