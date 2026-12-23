// documents {action: "package"}: file names in Links/, the report, refusals, and nothing half-made left behind.
import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { linkNames, reportText, packageDocument } from '../../src/package.js';
import { scriptPath } from '../../src/platform.js';
import { documents } from '../../src/tools/documents.js';

const setup = (info: object = {}, relinked = 1) => {
  const dir = mkdtempSync(join(tmpdir(), 'package-'));
  writeFileSync(join(dir, 'job.ai'), 'AI'); writeFileSync(join(dir, 'a.png'), 'PNG');
  const calls: any[] = [];
  const data: any = { name: 'job.ai', path: join(dir, 'job.ai'), saved: true, fonts: ['Arial-BoldMT'], embedded: 0, links: [{ uuid: '1', path: join(dir, 'a.png') }], ...info };
  const ctx: any = { rt: { cmd: async (cmd: string, args: any) => {
    calls.push([cmd, args]);
    return cmd === 'package_info' ? { ok: true, data } : cmd === 'package_relink' ? { ok: true, data: { relinked } } : { ok: false, error: 'no preflight here' };
  } } };
  return { dir, ctx, calls, out: join(dir, 'out') };
};
const json = (r: any) => JSON.parse(r.content[0].text);

describe('package', () => {
  it('two files of one name (also by case) get different names; one file placed twice is copied once', () => {
    expect([...linkNames(['/a/Logo.png', '/b/logo.png', '/a/Logo.png', '/c/x']).values()]).toEqual(['Logo.png', 'logo-2.png', 'x']);
  });
  it('copies the document and its links, relinks the copy, writes the report', async () => {
    const { dir, ctx, calls, out } = setup();
    const r = json(await packageDocument({ path: out }, ctx));
    expect(readdirSync(out).sort()).toEqual(['Links', 'Report.txt', 'job.ai']);
    expect(readFileSync(join(out, 'Links/a.png'), 'utf8')).toBe('PNG');
    expect(calls[1]).toEqual(['package_relink', { path: join(out, 'job.ai'), map: [[join(dir, 'a.png'), scriptPath(join(out, 'Links/a.png'))]] }]);
    expect(r).toMatchObject({ folder: out, links: [{ file: 'Links/a.png' }], fonts: ['Arial-BoldMT'], preflight: 'not run' });
    expect(r.missing).toBeUndefined();
  });
  it('a missing link is named in the reply and the report', async () => {
    const { ctx, out } = setup({ links: [{ uuid: '1', path: '/gone/b.png', missing: true, name: 'Photo' }] });
    const r = json(await packageDocument({ path: out }, ctx));
    expect(r.missing).toEqual([{ uuid: '1', name: 'Photo', file: '/gone/b.png' }]);
    expect(readFileSync(join(out, 'Report.txt'), 'utf8')).toMatch(/MISSING linked files \(1\)\n {2}\/gone\/b\.png/);
  });
  it('unsaved, never saved, a folder with files in it: refused, nothing written', async () => {
    const a = setup({ saved: false });
    expect(json(await packageDocument({ path: a.out }, a.ctx))).toMatchObject({ code: 'E_UNSAVED_GUARD', ran: 'no' });
    expect(existsSync(a.out)).toBe(false);
    const b = setup({ path: null });
    await expect(packageDocument({ path: b.out }, b.ctx)).rejects.toThrow(/saved as \.ai/);
    await expect(packageDocument({ path: b.dir }, b.ctx)).rejects.toThrow(/new or empty folder/);
    expect(readdirSync(b.dir).sort()).toEqual(['a.png', 'job.ai']);
  });
  it('a failed relink removes the half-made package and keeps an empty folder the user made', async () => {
    const a = setup({}, 0);
    expect(json(await packageDocument({ path: a.out }, a.ctx)).error).toMatch(/only 0 of 1/);
    expect(existsSync(a.out)).toBe(false);
    const b = setup({}, 0); mkdirSync(b.out);
    await packageDocument({ path: b.out }, b.ctx);
    expect(readdirSync(b.out)).toEqual([]);
  });
  it('report without problems, and not a batch step', () => {
    expect(reportText({ document: 'j.ai', date: '2027-01-01', links: [], missing: [], embedded: 2, fonts: [], pre: { summary: { errors: 1, warnings: 0 }, checks: { low_res: { severity: 'warning', count: 3 } }, inks: { process: ['Black'], spot: ['Gold'] } } }))
      .toMatch(/Embedded images: 2[\s\S]*Black\n {2}Gold \(spot\)[\s\S]*1 error\(s\)[\s\S]*warning: low_res ×3/);
    expect(() => documents.step!({ action: 'package', path: 'x' }, { settings: {} } as any)).toThrow(/works alone/);
  });
});
