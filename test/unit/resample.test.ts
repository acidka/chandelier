// B10 (issue #5): place {max_ppi} resamples an RGB PNG/JPEG down in Node, keeping its colour profile.
import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jpeg from 'jpeg-js';
import { placedPt, resampleFile, pngWithProfile, jpegWithProfile } from '../../src/resample.js';
import { encodePng, decodePng, decodeJpeg, type Img } from '../../src/image.js';
import { embeddedIcc } from '../../src/imagefile.js';

const dir = mkdtempSync(join(tmpdir(), 'aia-resample-'));
const img = (w: number, h: number, gray = false): Img => {
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { const v = (i % w) * 255 / w; rgb[i * 3] = v; rgb[i * 3 + 1] = gray ? v : 255 - v; rgb[i * 3 + 2] = gray ? v : 128; }
  return { w, h, rgb };
};
// a PNG chunk with a dummy CRC (the decoder here doesn't check it)
const chunk = (kind: string, data: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, Buffer.from(kind, 'latin1'), data, Buffer.alloc(4)]); };
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('place {max_ppi} (B10)', () => {
  it('placed size: native at the file ppi, contain, cover, stretched', () => {
    expect(placedPt([3000, 2000], 300, {}, 'pt')).toEqual([720, 480]);
    expect(placedPt([3000, 2000], null, {}, 'pt')).toEqual([3000, 2000]); // Illustrator: 72 ppi when unset
    expect(placedPt([3000, 2000], 300, { w: 100 }, 'mm').map(Math.round)).toEqual([283, 189]);
    expect(placedPt([3000, 2000], 300, { w: 100, h: 100, fit: 'cover' }, 'pt')).toEqual([150, 100]);
    expect(placedPt([3000, 2000], 300, { w: 100, h: 100, keep_ratio: false }, 'pt')).toEqual([100, 100]);
  });

  it('an RGB PNG is resampled to max_ppi at its placed size; the profile chunks come along', () => {
    const src = join(dir, 'big.png');
    const plain = encodePng(img(1200, 800));
    const iccp = chunk('iCCP', Buffer.from('sRGB\0\0xyz', 'latin1'));
    writeFileSync(src, Buffer.concat([plain.subarray(0, 33), iccp, plain.subarray(33)]));
    const r = resampleFile(src, dir, 300, { w: 1 }, 'in'); // 1 inch wide: 1200 ppi
    if (typeof r === 'string') throw new Error(r);
    expect(r).toMatchObject({ from: [1200, 800], to: [300, 200], ppi_before: 1200, ppi: 300 });
    const out = readFileSync(r.path);
    expect(decodePng(out)).toMatchObject({ w: 300, h: 200 });
    expect(out.includes(Buffer.from('iCCP'))).toBe(true);
  });

  it('left as it is: already at or below max_ppi, a grey image, not PNG/JPEG', () => {
    const low = join(dir, 'low.png'); writeFileSync(low, encodePng(img(300, 200)));
    expect(resampleFile(low, dir, 300, { w: 1 }, 'in')).toMatch(/already 300 ppi/);
    const grey = join(dir, 'grey.png');
    const g = encodePng(img(1200, 800, true)); g[25] = 2; // RGB that looks grey stays RGB…
    writeFileSync(grey, g);
    expect(typeof resampleFile(grey, dir, 300, { w: 1 }, 'in')).toBe('object');
    const gray8 = Buffer.from(g); gray8[25] = 0; writeFileSync(grey, gray8); // …a grey PNG is not touched
    expect(resampleFile(grey, dir, 300, { w: 1 }, 'in')).toMatch(/gray image is placed as it is/);
    const svg = join(dir, 'x.svg'); writeFileSync(svg, '<svg/>');
    expect(resampleFile(svg, dir, 300, {}, 'pt')).toMatch(/only PNG and JPEG/);
  });

  it('a JPEG keeps its ICC profile (APP2), split over segments when long', () => {
    const { w, h, rgb } = img(800, 400), data = Buffer.alloc(w * h * 4);
    for (let i = 0; i < w * h; i++) { data[i * 4] = rgb[i * 3]; data[i * 4 + 1] = rgb[i * 3 + 1]; data[i * 4 + 2] = rgb[i * 3 + 2]; data[i * 4 + 3] = 255; }
    const icc = Buffer.alloc(70000, 7);
    const src = join(dir, 'photo.jpg');
    writeFileSync(src, jpegWithProfile(Buffer.from(jpeg.encode({ data, width: w, height: h }, 90).data), icc));
    expect(embeddedIcc(src)?.equals(icc)).toBe(true);
    const r = resampleFile(src, dir, 200, { w: 2 }, 'in'); // 400 ppi → 200
    if (typeof r === 'string') throw new Error(r);
    expect(r.to).toEqual([400, 200]);
    expect(decodeJpeg(readFileSync(r.path))).toMatchObject({ w: 400, h: 200 });
    expect(embeddedIcc(r.path)?.equals(icc)).toBe(true);
  });

  it('pngWithProfile without profile chunks changes nothing', () => {
    const p = encodePng(img(4, 4));
    expect(pngWithProfile(p, p).equals(p)).toBe(true);
  });
});
