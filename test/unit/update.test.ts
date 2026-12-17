// Update notice (0.9.x): the daily npm check, its cache, and what status / doctor show.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newer, refreshUpdate, notice, cachedNotice, updateOff, DAY, REGISTRY } from '../../src/update.js';

const fakeFetch = (version: string, calls: string[] = []) => (async (url: string) => {
  calls.push(String(url));
  return { ok: true, json: async () => ({ version }) };
}) as unknown as typeof fetch;

describe('update notice', () => {
  it('compares versions', () => {
    expect(newer('0.9.1', '0.9.0')).toBe(true);
    expect(newer('0.10.0', '0.9.9')).toBe(true);
    expect(newer('0.9.0', '0.9.0')).toBe(false);
    expect(newer('0.8.12', '0.9.0')).toBe(false);
    expect(newer('1.0.0', '1.0.0-rc.1')).toBe(true);
    expect(newer('1.0.0-rc.1', '1.0.0')).toBe(false);
  });

  it('asks npm at most once a day and keeps the answer', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'upd-')), 'sub', 'update.json'), calls: string[] = [];
    const now = 1_000_000_000_000;
    expect(await refreshUpdate({ file, now, fetchFn: fakeFetch('9.9.9', calls), env: {} })).toEqual({ checked: now, latest: '9.9.9' });
    expect(calls).toEqual([REGISTRY]);
    expect(JSON.parse(readFileSync(file, 'utf8')).latest).toBe('9.9.9');
    await refreshUpdate({ file, now: now + DAY - 1, fetchFn: fakeFetch('9.9.10', calls), env: {} });
    expect(calls.length).toBe(1); // still fresh
    expect((await refreshUpdate({ file, now: now + DAY + 1, fetchFn: fakeFetch('9.9.10', calls), env: {} }))?.latest).toBe('9.9.10');
    expect(calls.length).toBe(2);
  });

  it('says nothing when off, offline or given garbage', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'upd-')), 'update.json'), calls: string[] = [];
    expect(await refreshUpdate({ file, fetchFn: fakeFetch('9.9.9', calls), env: { CHANDELIER_UPDATE_CHECK: '0' } })).toBeNull();
    expect(calls.length).toBe(0);
    expect(updateOff({ CHANDELIER_UPDATE_CHECK: 'off' })).toBe(true);
    const offline = (async () => { throw new Error('ENOTFOUND'); }) as unknown as typeof fetch;
    expect(await refreshUpdate({ file, fetchFn: offline, env: {} })).toBeNull();
    expect(await refreshUpdate({ file, fetchFn: fakeFetch('<html>'), env: {} })).toBeNull();
  });

  it('a notice only for a newer version', () => {
    expect(notice({ checked: 1, latest: '0.9.0' }, '0.9.0')).toBeUndefined();
    expect(notice({ checked: 1, latest: '0.9.2' }, '0.9.0')).toMatchObject({ latest: '0.9.2', current: '0.9.0' });
    const file = join(mkdtempSync(join(tmpdir(), 'upd-')), 'update.json');
    writeFileSync(file, JSON.stringify({ checked: 1, latest: '99.0.0' }));
    expect(cachedNotice(file, {})?.latest).toBe('99.0.0');
    expect(cachedNotice(file, { CHANDELIER_UPDATE_CHECK: '0' })).toBeUndefined();
    expect(cachedNotice(join(file, 'missing'), {})).toBeUndefined();
  });
});
