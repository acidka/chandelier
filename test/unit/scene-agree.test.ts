import { describe, expect, it } from 'vitest';
import { agree } from '../../src/scene/agree.js';
import { rasterize, rmse, type RShape } from '../../src/scene/raster.js';
import type { Seg } from '../../src/fitcurve.js';

const W = 80, H = 80, K = 0.5523;
const circle = (cx: number, cy: number, r: number): Seg[] => {
  const p = [[cx + r, cy], [cx, cy + r], [cx - r, cy], [cx, cy - r]], t = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  return p.map((a, i) => { const j = (i + 1) % 4, b = p[j]; return [a, [a[0] + t[i][0] * r * K, a[1] + t[i][1] * r * K], [b[0] - t[j][0] * r * K, b[1] - t[j][1] * r * K], b] as Seg; });
};
const box = (x: number, y: number, w: number, h: number): Seg[] => {
  const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return p.map((a, i) => { const b = p[(i + 1) % 4]; return [a, a, b, b] as Seg; });
};
const ink = (l: Seg[]): RShape => ({ loops: [l], rgb: [20, 20, 40] });
const draw = (s: RShape[]) => rasterize(s, W, H).img;
const run = (from: Seg[], to: Seg[], known: (px: number) => boolean = () => true) => {
  const shapes = [ink(from)], image = draw([ink(to)]), before = rmse(draw(shapes), image);
  agree(shapes, image, { free: () => true, known, render: () => draw(shapes) });
  return { loop: shapes[0].loops[0], before, after: rmse(draw(shapes), image) };
};

describe('agree: outlines moved to where the render has the image\'s ink', () => {
  it('a circle fitted 0.5 px too small comes out at its size, with its anchors and smooth joints', () => {
    const from = circle(40, 40, 19.5), copy = JSON.stringify(from), r = run(from, circle(40, 40, 20));
    expect(r.after).toBeLessThan(r.before * 0.4);
    expect(r.loop).toHaveLength(4);
    expect(JSON.stringify(from)).toBe(copy); // fits and caches share these segments
    r.loop.forEach((c, i) => {
      const p = r.loop[(i + 3) % 4], a = [c[1][0] - c[0][0], c[1][1] - c[0][1]], b = [p[3][0] - p[2][0], p[3][1] - p[2][1]];
      expect(p[3]).toEqual(c[0]);
      expect(Math.abs(a[0] * b[1] - a[1] * b[0]) / Math.hypot(...a) / Math.hypot(...b)).toBeLessThan(0.02);
    });
  });
  it('a thin line drawn too thin gets its width, and its sides stay straight', () => {
    const r = run(box(20, 10, 1.6, 60), box(19.8, 10, 2.4, 60));
    expect(r.after).toBeLessThan(r.before * 0.5);
    for (const c of r.loop) { expect(c[1]).toEqual(c[0]); expect(c[2]).toEqual(c[3]); }
  });
  it('a curve two stacked shapes share moves in both (the lower one showed as a hairline)', () => {
    const from = circle(40, 40, 20), back = [...from].reverse().map((c) => [c[3], c[2], c[1], c[0]] as Seg);
    const shapes: RShape[] = [{ loops: [back], rgb: [250, 120, 20] }, ink(from)], image = draw([ink(circle(40, 40, 19.3))]);
    agree(shapes, image, { free: () => true, known: () => true, render: () => draw(shapes) });
    const top = shapes[1].loops[0];
    expect(top[0][0][0]).toBeLessThan(59.7);
    expect([...shapes[0].loops[0]].reverse().map((c) => [c[3], c[2], c[1], c[0]])).toEqual(top);
  });
  it('a curve along a shape that may not move stays with it', () => {
    const from = circle(40, 40, 20), shapes: RShape[] = [{ loops: [circle(40, 40, 20)], rgb: [250, 120, 20] }, ink(from)], image = draw([ink(circle(40, 40, 19.3))]);
    agree(shapes, image, { free: (i) => i === 1, known: () => true, render: () => draw(shapes) });
    shapes[1].loops[0].forEach((c, i) => c.forEach((p, k) => p.forEach((v, d) => expect(v).toBeCloseTo(from[i][k][d], 3))));
  });
  it('where the image says nothing about the scene (dropped, text, outside a crop) nothing moves', () => {
    const from = circle(40, 40, 19), r = run(from, circle(40, 40, 20), () => false);
    expect(r.loop).toEqual(from);
  });
});
