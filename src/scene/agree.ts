// scene analyze, last geometry step: render and compare (2026-12-31). Every fit before this one follows edge POINTS
// (subpixel.ts) within a tolerance; what is left is where our render and the image still disagree along an outline.
// Here each drawn outline is moved to where the render has as much ink across it as the image does: along the normal
// at ~1 px steps, the summed difference image − render over ±1.25 px, over the contrast of the two sides, is how far
// the curve is off. One least-squares step over the whole scene moves anchors and handles (no anchor added). A curve
// that several stacked shapes share is ONE curve here: moved in the shape on top only, the one below showed as a
// hairline round it. A smooth joint has one turn for both handles, so it stays smooth; a straight side stays straight.
import { bez, type Seg } from '../fitcurve.js';
import type { Img } from '../image.js';
import { flatten, type RShape } from './raster.js';

export interface AgreeOpts {
  /** the shape at this index may be moved */
  free: (i: number) => boolean;
  /** the image's pixel (index) is drawn by the scene: elsewhere (dropped, text, outside a crop) it says nothing */
  known: (px: number) => boolean;
  render: () => Img;
  rounds?: number;
}

const MOVE = 1, HANDLE = 0.1; // resistance to moving an anchor; to turning or stretching a handle (× its length²)
const SMOOTH = Math.cos((15 * Math.PI) / 180), MAX = 1.5; // px an anchor may end up from where it was fitted
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

function sample(im: Img, x: number, y: number, o: number[]): void {
  const fx = Math.max(0, Math.min(im.w - 1.001, x - 0.5)), fy = Math.max(0, Math.min(im.h - 1.001, y - 0.5));
  const x0 = fx | 0, y0 = fy | 0, a = fx - x0, b = fy - y0, i = (y0 * im.w + x0) * 3, d = im.w * 3, P = im.rgb;
  for (let k = 0; k < 3; k++) o[k] = (P[i + k] * (1 - a) + P[i + 3 + k] * a) * (1 - b) + (P[i + d + k] * (1 - a) + P[i + d + 3 + k] * a) * b;
}

/** a curve once, whichever shapes draw it (either way round); anchors by index. Its handles are 2 × its index (at a)
 * and + 1 (at b) */
interface Curve { a: number; b: number; seg: Seg; straight: boolean; /** runs along a shape that may not move */ held?: boolean }

/** moves the free shapes' loops (replaced, not written into: fits and caches share the segments) */
export function agree(shapes: RShape[], image: Img, o: AgreeOpts): void {
  const { w, h } = image;
  if (w < 6 || h < 6) return;
  const pos: number[][] = [], anchors = new Map<string, number>(), curves: Curve[] = [], ids = new Map<string, number>();
  const key = (p: number[]) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
  const anchor = (p: number[]) => { const k = key(p); let i = anchors.get(k); if (i === undefined) { anchors.set(k, (i = pos.length)); pos.push([p[0], p[1]]); } return i; };
  const uses: { sh: RShape; loops: { c: number; rev: boolean }[][] }[] = [];
  shapes.forEach((sh, i) => {
    if (!o.free(i)) return;
    uses.push({ sh, loops: sh.loops.map((l) => l.map((c) => {
      const f = c.map(key), fwd = f.join(' '), back = [...f].reverse().join(' ');
      let id = ids.get(fwd);
      if (id !== undefined) return { c: id, rev: false };
      if ((id = ids.get(back)) !== undefined) return { c: id, rev: true };
      ids.set(fwd, (id = curves.length));
      const dx = c[3][0] - c[0][0], dy = c[3][1] - c[0][1], L = Math.hypot(dx, dy);
      const straight = L > 0 && [c[1], c[2]].every((p) => Math.abs((p[0] - c[0][0]) * dy - (p[1] - c[0][1]) * dx) / L < 0.01);
      curves.push({ a: anchor(c[0]), b: anchor(c[3]), seg: c, straight });
      return { c: id, rev: false };
    })) });
  });
  if (!curves.length) return;
  // a curve along a shape that stays (a tower's stripes on the tower, drawn as one quad) stays with it, or that shape
  // shows as a hairline beside it: 80 % of the curve within 1 px of its outline
  const fixed = new Set<number>(), cell = (x: number, y: number) => Math.floor(y) * (w + 4) + Math.floor(x);
  shapes.forEach((sh, i) => { if (!o.free(i)) for (const p of flatten(sh.loops).flat()) fixed.add(cell(p[0], p[1])); });
  if (fixed.size) for (const c of curves) {
    const pts = flatten([[c.seg]])[0];
    c.held = pts.filter(([x, y]) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => fixed.has(cell(x + dx, y + dy))))).length >= 0.8 * pts.length;
  }
  const vec = (k: number) => { const s = curves[k >> 1].seg, [p, q] = k & 1 ? [s[3], s[2]] : [s[0], s[1]]; return [q[0] - p[0], q[1] - p[1]]; };
  // handles that meet smoothly in some outline turn together
  const root = Array.from({ length: 2 * curves.length }, (_, i) => i), find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const joints: [number, number][] = [];
  for (const u of uses) for (const l of u.loops) l.forEach((x, i) => {
    const y = l[(i + 1) % l.length], p = 2 * x.c + (x.rev ? 0 : 1), q = 2 * y.c + (y.rev ? 1 : 0), a = vec(p), b = vec(q), m = Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]);
    if (m > 0.0025 && -(a[0] * b[0] + a[1] * b[1]) / m > SMOOTH) { joints.push([p, q]); root[find(p)] = find(q); }
  });
  const start = pos.map((p) => [p[0], p[1]]), N = 2 * pos.length, H = 2 * curves.length;
  for (let round = 0; round < (o.rounds ?? 2); round++) {
    const now = o.render(), rows: Rows = { idx: [], val: [], off: [], ds: [] }, { off } = rows;
    for (const u of uses) if (!u.sh.grad) for (const l of u.loops) for (const { c } of l) {
      if (curves[c].held) continue;
      const { a, b } = curves[c], k = 2 * c;
      measureCurve(rows, curves[c], u.sh.rgb, now, image, o.known, [2 * a, 2 * a + 1, 2 * b, 2 * b + 1, N + find(k), N + H + k, N + find(k + 1), N + H + k + 1]);
    }
    if (!off.length) return;
    // unknowns: anchors' dx, dy, then a turn per handle (at its root), then a stretch per handle
    const lam = new Float64Array(N + 2 * H).fill(1e-6);
    lam.fill(MOVE, 0, N);
    for (let k = 0; k < H; k++) { const v = vec(k), r = HANDLE * (v[0] * v[0] + v[1] * v[1]); lam[N + find(k)] += r; lam[N + H + k] += r; }
    curves.forEach((c, i) => { if (c.held) for (const k of [2 * c.a, 2 * c.a + 1, 2 * c.b, 2 * c.b + 1, N + find(2 * i), N + find(2 * i + 1), N + H + 2 * i, N + H + 2 * i + 1]) lam[k] = 1e6; });
    const x = solve(lam, rows), hs = Array.from({ length: H }, (_, k) => {
      const v = vec(k), a = clamp(x[N + find(k)], 0.3), s = 1 + clamp(x[N + H + k], 0.3), cs = Math.cos(a) * s, sn = Math.sin(a) * s;
      return [cs * v[0] - sn * v[1], sn * v[0] + cs * v[1]];
    });
    pos.forEach((p, i) => { for (let k = 0; k < 2; k++) p[k] = start[i][k] + clamp(p[k] + x[2 * i + k] - start[i][k], MAX); });
    // a curve running smoothly into a straight side keeps running into it
    for (const [p, q] of joints) for (const [k, s] of [[p, q], [q, p]]) {
      const c = curves[s >> 1];
      if (!c.straight || curves[k >> 1].straight) continue;
      const [e, f] = s & 1 ? [pos[c.b], pos[c.a]] : [pos[c.a], pos[c.b]], d = [e[0] - f[0], e[1] - f[1]], g = Math.hypot(hs[k][0], hs[k][1]) / (Math.hypot(d[0], d[1]) || 1);
      hs[k] = [d[0] * g, d[1] * g];
    }
    curves.forEach((c, i) => {
      const a = pos[c.a], b = pos[c.b], s = c.seg;
      if (c.straight) {
        const dx = s[3][0] - s[0][0], dy = s[3][1] - s[0][1], at = (p: number[]) => { const f = ((p[0] - s[0][0]) * dx + (p[1] - s[0][1]) * dy) / (dx * dx + dy * dy); return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]; };
        c.seg = [[...a], at(s[1]), at(s[2]), [...b]] as Seg;
      } else c.seg = [[...a], [a[0] + hs[2 * i][0], a[1] + hs[2 * i][1]], [b[0] + hs[2 * i + 1][0], b[1] + hs[2 * i + 1][1]], [...b]] as Seg;
    });
    for (const u of uses) u.sh.loops = u.loops.map((l) => l.map(({ c, rev }) => { const s = curves[c].seg; return rev ? ([s[3], s[2], s[1], s[0]] as Seg) : s; }));
  }
}

/** one sample per row: 8 unknowns with their effect on the curve's place there, how far off it is, its length */
interface Rows { idx: number[]; val: number[]; off: number[]; ds: number[] }

/** how far a curve is off along its length, where it shows as an edge of a shape filled rgb. at: its unknowns (a's dx,
 * dy, b's dx, dy, turn and stretch of the handle at a, of the one at b) */
function measureCurve(rows: Rows, { seg: c, straight }: Curve, rgb: number[], now: Img, image: Img, known: (px: number) => boolean, at: number[]): void {
  const { w, h } = image, [p0, p1, p2, p3] = c, A = [0, 0, 0], B = [0, 0, 0], R = [0, 0, 0], I = [0, 0, 0], U = [0, 0, 0];
  const knownAt = (x: number, y: number) => known(Math.floor(y) * w + Math.floor(x));
  const a = [p1[0] - p0[0], p1[1] - p0[1]], b = [p2[0] - p3[0], p2[1] - p3[1]];
  const len = Math.hypot(a[0], a[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(b[0], b[1]), m = Math.max(4, Math.ceil(len));
  for (let q = 0; q < m; q++) {
    const t = (q + 0.5) / m, v = 1 - t, [x, y] = bez(c, t);
    if (x < 2 || y < 2 || x > w - 2 || y > h - 2) continue;
    const dx = v * v * a[0] + 2 * v * t * (p2[0] - p1[0]) - t * t * b[0], dy = v * v * a[1] + 2 * v * t * (p2[1] - p1[1]) - t * t * b[1], l = Math.hypot(dx, dy);
    if (l < 1e-6) continue;
    const nx = dy / l, ny = -dx / l;
    if (!knownAt(x + nx * 1.5, y + ny * 1.5) || !knownAt(x - nx * 1.5, y - ny * 1.5)) continue;
    sample(now, x + nx * 1.5, y + ny * 1.5, A); sample(now, x - nx * 1.5, y - ny * 1.5, B);
    let da = 0, db = 0;
    for (let k = 0; k < 3; k++) { da += Math.abs(A[k] - rgb[k]); db += Math.abs(B[k] - rgb[k]); }
    // the side nearer the fill is the inside; neither (hidden under a shape above) or both: no edge shows here
    if (Math.min(da, db) > 0.5 * Math.max(da, db)) continue;
    const side = da < db ? 1 : -1, O = da < db ? B : A;
    let uu = 0;
    for (let k = 0; k < 3; k++) { U[k] = rgb[k] - O[k]; uu += U[k] * U[k]; }
    if (uu < 1600) continue; // two near tones: JPEG noise is as large as the difference
    let d = 0;
    for (let s = -1.25; s <= 1.25; s += 0.25) { sample(now, x + nx * s, y + ny * s, R); sample(image, x + nx * s, y + ny * s, I); for (let k = 0; k < 3; k++) d += (I[k] - R[k]) * U[k]; }
    let wb = 3 * v * t * t + t * t * t, h1 = 3 * v * v * t, h2 = 3 * v * t * t;
    if (straight) { wb = Math.hypot(x - p0[0], y - p0[1]) / Math.hypot(p3[0] - p0[0], p3[1] - p0[1]); h1 = h2 = 0; }
    rows.off.push(-side * clamp((d * 0.25) / uu, 0.6)); rows.ds.push(len / m); rows.idx.push(...at);
    rows.val.push((1 - wb) * nx, (1 - wb) * ny, wb * nx, wb * ny, h1 * (a[0] * ny - a[1] * nx), h1 * (a[0] * nx + a[1] * ny), h2 * (b[0] * ny - b[1] * nx), h2 * (b[0] * nx + b[1] * ny));
  }
}

/** least squares with resistance lam: conjugate gradients, preconditioned by the diagonal */
function solve(lam: Float64Array, { idx, val, off, ds }: Rows): Float64Array {
  const n = lam.length, m = off.length, x = new Float64Array(n), r = new Float64Array(n), D = Float64Array.from(lam);
  for (let s = 0; s < m; s++) for (let q = 8 * s; q < 8 * s + 8; q++) { r[idx[q]] += ds[s] * off[s] * val[q]; D[idx[q]] += ds[s] * val[q] * val[q]; }
  const z = r.map((v, i) => v / D[i]), p = z.slice(), y = new Float64Array(n);
  let rr = 0;
  for (let i = 0; i < n; i++) rr += r[i] * z[i];
  for (let k = 0; k < 60 && rr > 1e-9; k++) {
    for (let i = 0; i < n; i++) y[i] = lam[i] * p[i];
    for (let s = 0; s < m; s++) { let e = 0; for (let q = 8 * s; q < 8 * s + 8; q++) e += val[q] * p[idx[q]]; e *= ds[s]; for (let q = 8 * s; q < 8 * s + 8; q++) y[idx[q]] += e * val[q]; }
    let py = 0;
    for (let i = 0; i < n; i++) py += p[i] * y[i];
    const al = rr / py;
    let r2 = 0;
    for (let i = 0; i < n; i++) { x[i] += al * p[i]; r[i] -= al * y[i]; z[i] = r[i] / D[i]; r2 += r[i] * z[i]; }
    for (let i = 0; i < n; i++) p[i] = z[i] + (r2 / rr) * p[i];
    rr = r2;
  }
  return x;
}
