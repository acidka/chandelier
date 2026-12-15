// Issue #5 C15: the same failing call is refused after 3 failures in a row or 5 in 10 minutes.
import { describe, it, expect } from 'vitest';
import { Breaker } from '../../src/breaker.js';

describe('Breaker', () => {
  it('refuses the 4th identical call after 3 failures; other arguments still run', () => {
    const b = new Breaker(), k = b.key('modify_items', { refs: '12', x: 5, timeout: 9 });
    for (let i = 0; i < 3; i++) { expect(b.check('modify_items', k)).toBeNull(); b.record(k, false, 'MRAP'); }
    expect(b.check('modify_items', k)).toMatch(/3 times in a row.*MRAP/);
    expect(b.key('modify_items', { x: 5, refs: '12' })).toBe(k); // key order, timeout ignored
    expect(b.check('modify_items', b.key('modify_items', { refs: '12', x: 6 }))).toBeNull();
  });
  it('a success resets; pass/fail loops are caught by the window', () => {
    const b = new Breaker(), k = b.key('run_script', { code: 'x' });
    b.record(k, false, 'e'); b.record(k, false, 'e'); b.record(k, true);
    expect(b.check('run_script', k)).toBeNull();
    const t = 1_000_000;
    const k2 = b.key('run_script', { code: 'y' });
    for (let i = 0; i < 5; i++) { b.record(k2, false, 'e', t + i); b.record(k2, true); }
    expect(b.check('run_script', k2, t + 10)).toMatch(/5 times in 10 minutes/);
    expect(b.check('run_script', k2, t + 11 * 60_000)).toBeNull();
  });
  it('status and configure are never counted; the env turns it off', () => {
    expect(new Breaker().key('status', {})).toBeNull();
    expect(Breaker.fromEnv('0')).toBeNull();
    expect(Breaker.fromEnv('4')?.row).toBe(4);
    expect(Breaker.fromEnv(undefined)?.row).toBe(3);
  });
});
