// B10 (issue #5): place {max_ppi} — an RGB PNG or JPEG with far more pixels than its placed size needs is resampled
// down to max_ppi in Node (area average) before Illustrator sees it, so documents and PDFs don't carry 1 200 ppi photos.
// Only RGB: a CMYK or grey image would come back as RGB, which changes how it separates. The colour profile (PNG iCCP,
// JPEG APP2) is copied into the new file. The result is embedded (the temp file goes away with the server).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import jpeg from 'jpeg-js';
import { decodeImage, encodePng, resize, sniff, type Img } from './image.js';
import { imageColorMode, imagePpi, embeddedIcc } from './imagefile.js';

export const PT = { pt: 1, px: 1, mm: 72 / 25.4, in: 72 } as const;
export type Units = keyof typeof PT;

export interface SizeArgs { w?: number; h?: number; keep_ratio?: boolean; fit?: 'contain' | 'cover' }

/** The size in points the image will have once placed, from its pixels and file ppi (Illustrator: 72 when unset). */
export function placedPt(px: [number, number], filePpi: number | null, a: SizeArgs, units: Units): [number, number] {
  const k = 72 / (filePpi || 72), nw = px[0] * k, nh = px[1] * k, u = PT[units];
  const W = a.w !== undefined ? a.w * u : undefined, H = a.h !== undefined ? a.h * u : undefined;
  if (W === undefined && H === undefined) return [nw, nh];
  if (a.fit === 'cover' && W !== undefined && H !== undefined) { const s = Math.max(W / nw, H / nh); return [nw * s, nh * s]; }
  if (a.keep_ratio === false) return [W ?? nw, H ?? nh];
  const s = Math.min(W !== undefined ? W / nw : Infinity, H !== undefined ? H / nh : Infinity);
  return [nw * s, nh * s];
}

export interface Resampled { path: string; from: [number, number]; to: [number, number]; ppi_before: number; ppi: number; size_pt: [number, number]; note?: string }

/** Resample `path` to `maxPpi` at `sizePt`, into `dir`. A string: why it was left as it is. */
export function resampleFile(path: string, dir: string, maxPpi: number, a: SizeArgs, units: Units): Resampled | string {
  const buf = readFileSync(path), kind = sniff(buf);
  if (!kind) return 'max_ppi: only PNG and JPEG files are resampled; placed as it is';
  const mode = imageColorMode(path);
  if (mode !== 'rgb') return `max_ppi: a ${mode} image is placed as it is (resampling here would make it RGB); resample it in an image editor`;
  const px: [number, number] = kind === 'png' ? [buf.readUInt32BE(16), buf.readUInt32BE(20)] : jpegSize(buf);
  const size = placedPt(px, imagePpi(path), a, units);
  const ppi = Math.min(px[0] / (size[0] / 72), px[1] / (size[1] / 72));
  if (ppi <= maxPpi * 1.02) return `max_ppi: already ${Math.round(ppi)} ppi at this size; placed as it is`;
  const to: [number, number] = [Math.max(1, Math.round(size[0] / 72 * maxPpi)), Math.max(1, Math.round(size[1] / 72 * maxPpi))];
  const img = resize(decodeImage(buf), to[0], to[1]);
  const out = join(dir, `resampled-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${kind === 'png' ? 'png' : 'jpg'}`);
  writeFileSync(out, kind === 'png' ? pngWithProfile(encodePng(img), buf) : jpegWithProfile(encodeJpeg(img), embeddedIcc(path)));
  const deep = kind === 'png' && buf[24] === 16;
  return { path: out, from: px, to, ppi_before: Math.round(ppi), ppi: maxPpi, size_pt: size, ...(deep ? { note: '16-bit PNG saved as 8-bit' } : {}) };
}

function jpegSize(b: Buffer): [number, number] {
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  throw new Error('JPEG without a frame header');
}

function encodeJpeg(img: Img): Buffer {
  const data = Buffer.alloc(img.w * img.h * 4);
  for (let i = 0; i < img.w * img.h; i++) { data[i * 4] = img.rgb[i * 3]; data[i * 4 + 1] = img.rgb[i * 3 + 1]; data[i * 4 + 2] = img.rgb[i * 3 + 2]; data[i * 4 + 3] = 255; }
  return Buffer.from(jpeg.encode({ data, width: img.w, height: img.h }, 92).data);
}

/** Copy the source PNG's iCCP / sRGB / gAMA / cHRM chunks into the new PNG, after its IHDR. */
export function pngWithProfile(png: Buffer, src: Buffer): Buffer {
  const keep: Buffer[] = [];
  for (let i = 8; i + 12 <= src.length;) {
    const len = src.readUInt32BE(i), kind = src.toString('latin1', i + 4, i + 8);
    if (kind === 'iCCP' || kind === 'sRGB' || kind === 'gAMA' || kind === 'cHRM') keep.push(src.subarray(i, i + 12 + len));
    if (kind === 'IDAT' || kind === 'IEND') break;
    i += 12 + len;
  }
  if (!keep.length) return png;
  const at = 8 + 12 + png.readUInt32BE(8); // after IHDR
  return Buffer.concat([png.subarray(0, at), ...keep, png.subarray(at)]);
}

/** Insert an ICC profile as APP2 ICC_PROFILE segments after the JPEG's APP0 (or SOI). */
export function jpegWithProfile(jpg: Buffer, icc: Buffer | null): Buffer {
  if (!icc || !icc.length) return jpg;
  const MAX = 65519, n = Math.ceil(icc.length / MAX), segs: Buffer[] = [];
  for (let k = 0; k < n; k++) {
    const part = icc.subarray(k * MAX, (k + 1) * MAX), head = Buffer.alloc(18);
    head[0] = 0xff; head[1] = 0xe2; head.writeUInt16BE(2 + 14 + part.length, 2);
    head.write('ICC_PROFILE\0', 4, 'latin1'); head[16] = k + 1; head[17] = n;
    segs.push(head, part);
  }
  let at = 2;
  if (jpg[2] === 0xff && jpg[3] === 0xe0) at = 4 + jpg.readUInt16BE(4);
  return Buffer.concat([jpg.subarray(0, at), ...segs, jpg.subarray(at)]);
}
