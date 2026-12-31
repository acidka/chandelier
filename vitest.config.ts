import { defineConfig } from 'vitest/config';

// CHANDELIER_TEST_SLOW=<factor> stretches time limits on slow machines (an emulated x64 VM starts PowerShell in ~50 s).
// 60 s a test: most take milliseconds, the longest scene tests ~7 s alone, but the CI Mac is the owner's own machine and can
// be 10× slower when busy (2026-12-23). The limit only catches hangs, so tests set no shorter one of their own.
const slow = Number(process.env.CHANDELIER_TEST_SLOW) || 1;
// CHANDELIER_LOCK=0: test servers share no write lock in ~/.chandelier (unit test doclock uses its own folder).
// Quiet (owner, 2026-12-31: agents read this output): only failures, their console output and the totals; everything:
// npx vitest run --reporter=verbose --silent=false
const reporters = process.env.GITHUB_ACTIONS ? ['minimal', 'github-actions'] : ['minimal'];
export default defineConfig({ test: { reporters, silent: 'passed-only', env: { CHANDELIER_LOCK: '0' }, include: ['test/unit/**/*.test.ts'], testTimeout: 60_000 * slow, hookTimeout: 10_000 * slow } });
