// F3 (pre-1.0): chandelier-mcp run job.json — the job file, exit codes and usage (the live run is in the CHANGELOG).
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jobOf, exitCode, runJob } from '../../src/run-cli.js';

const reply = (o: unknown, isError = false) => ({ isError, content: [{ type: 'text' as const, text: JSON.stringify(o) }] });

describe('chandelier-mcp run', () => {
  it('reads batch arguments, a bare array of steps, or one tool call', () => {
    expect(jobOf({ steps: [{ tool: 'create_shape' }], expect_doc: { name: 'A' } })).toEqual({ tool: 'batch', args: { steps: [{ tool: 'create_shape' }], expect_doc: { name: 'A' } } });
    expect(jobOf([{ tool: 'x' }])).toEqual({ tool: 'batch', args: { steps: [{ tool: 'x' }] } });
    expect(jobOf({ tool: 'export', args: { format: 'pdf' } })).toEqual({ tool: 'export', args: { format: 'pdf' } });
    expect(() => jobOf({ foo: 1 })).toThrow(/steps/);
  });
  it('exit codes from ok and ran', () => {
    expect(exitCode(reply({ completed: 2 }), false)).toBe(0);
    expect(exitCode(reply({ dry_run: true, ok: false }), true)).toBe(4);
    expect(exitCode(reply({ dry_run: true, ok: true }), true)).toBe(0);
    expect(exitCode(reply({ code: 'E_ARGS', ran: 'no' }, true), false)).toBe(1);
    expect(exitCode(reply({ code: 'E_REF_NOT_FOUND', ran: 'yes' }, true), false)).toBe(2);
    expect(exitCode(reply({ code: 'E_TIMEOUT', ran: 'maybe' }, true), false)).toBe(3);
  });
  it('usage errors exit 64 without starting anything', async () => {
    const errs: string[] = [];
    const err = (s: string) => errs.push(s);
    expect(await runJob([], undefined, err)).toBe(64);
    expect(await runJob(['a.json', '--bogus'], undefined, err)).toBe(64);
    expect(await runJob(['a.json', '--key'], undefined, err)).toBe(64);
    expect(await runJob(['--help'], undefined, err)).toBe(0);
    const d = mkdtempSync(join(tmpdir(), 'aia-run-'));
    writeFileSync(join(d, 'bad.json'), '{"foo": 1}');
    expect(await runJob([join(d, 'bad.json')], undefined, err)).toBe(64);
    writeFileSync(join(d, 'one.json'), '{"tool": "export", "args": {}}');
    expect(await runJob([join(d, 'one.json'), '--dry-run'], undefined, err)).toBe(64);
    expect(errs.join('\n')).toMatch(/Unknown option: --bogus[\s\S]*Exit codes: 0 ok[\s\S]*--dry-run works with batch jobs/);
  });
});
