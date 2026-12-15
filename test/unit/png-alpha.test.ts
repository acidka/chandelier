// Issue #5 A4b: background "transparent" must give an RGBA PNG even when Illustrator writes RGB.
import { describe, it, expect } from 'vitest';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { encodePng, decodePng, ensureRgbaPngFile, shrinkPngFile } from '../../src/image.js';

const dir = mkdtempSync(join(tmpdir(), 'png-alpha-'));
const rgb = (w: number, h: number) => ({ w, h, rgb: new Uint8Array(w * h * 3).fill(90) });

describe('ensureRgbaPngFile', () => {
  it('rewrites an RGB PNG as RGBA, opaque, same pixels', () => {
    const f = join(dir, 'rgb.png');
    writeFileSync(f, encodePng(rgb(4, 3)));
    expect(readFileSync(f)[25]).toBe(2);
    expect(ensureRgbaPngFile(f)).toBe(true);
    const buf = readFileSync(f), img = decodePng(buf);
    expect(buf[25]).toBe(6);
    expect([...img.a!]).toEqual(Array(12).fill(255));
    expect(img.rgb[0]).toBe(90);
  });
  it('leaves an RGBA PNG alone; shrinking keeps alpha', () => {
    const f = join(dir, 'rgba.png');
    writeFileSync(f, encodePng({ ...rgb(40, 20), a: new Uint8Array(800).fill(0) }));
    expect(ensureRgbaPngFile(f)).toBe(false);
    shrinkPngFile(f, 10);
    expect(readFileSync(f)[25]).toBe(6);
  });
});

// Issue #5 B7: a one-colour export is reported.
import { blankColor } from '../../src/image.js';
describe('blankColor', () => {
  it('names the one colour, or null when there is content', () => {
    expect(blankColor({ w: 200, h: 100, rgb: new Uint8Array(60000).fill(255) })).toBe('#ffffff');
    expect(blankColor({ w: 2, h: 1, rgb: new Uint8Array(6), a: new Uint8Array(2) })).toBe('transparent');
    const img = { w: 300, h: 300, rgb: new Uint8Array(270000).fill(255) };
    for (let y = 100; y < 200; y++) for (let x = 100; x < 200; x++) img.rgb[(y * 300 + x) * 3] = 0;
    expect(blankColor(img)).toBeNull();
  });
});
