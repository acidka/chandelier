// P2 (pre-1.0): chandelier-mcp try — the sample job is a valid batch, and a bad option exits 64.
import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { SAMPLE_STEPS, runTry } from '../../src/try-cli.js';
import { TOOLS } from '../../src/tools/index.js';

describe('chandelier-mcp try', () => {
  it('every sample step is a valid batch step', () => {
    for (const s of SAMPLE_STEPS) {
      const tool = TOOLS.find((t) => t.name === s.tool)!;
      expect(tool?.step, s.tool).toBeTruthy();
      expect(z.object(tool.shape).strict().safeParse(s.args).success, JSON.stringify(s)).toBe(true);
    }
  });
  it('a bad option exits 64 and says how', async () => {
    const out: string[] = [];
    expect(await runTry(['--nope'], (s) => out.push(s))).toBe(64);
    expect(out[0]).toMatch(/Usage: chandelier-mcp try \[--launch\]/);
  });
});
