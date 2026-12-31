import { expect, it } from 'vitest';
// @ts-expect-error plain JS helper of the live suites
import { hidden } from '../quiet.mjs';

it('quiet live suites hide passed checks and progress, never a failure, a skip or a summary', () => {
  for (const l of ['ok   status   5.1 ms  {"running":true}', '     foreground after save/export: Finder', '— copy: foreground process is Finder', '\n=== Illustrator 29.1.0 ===']) expect(hidden(l), l).toBe(true);
  for (const l of ['FAIL status   5.1 ms  {}', 'ok   x ✗ late', '2 FAILED', 'all live checks passed', 'skip: no variable font installed', 'Refusing: documents are open', 'NOTE: Illustrator is in front', 'something new']) expect(hidden(l), l).toBe(false);
});
