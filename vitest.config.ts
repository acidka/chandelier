import { defineConfig } from 'vitest/config';

// CHANDELIER_TEST_SLOW=<factor> stretches time limits on slow machines (an emulated x64 VM starts PowerShell in ~50 s).
// 15 s a test: scene analyze with shape models (2026-11-29) runs ~2× longer; several scene tests analyze more than once.
const slow = Number(process.env.CHANDELIER_TEST_SLOW) || 1;
// CHANDELIER_LOCK=0: test servers share no write lock in ~/.chandelier (unit test doclock uses its own folder).
export default defineConfig({ test: { env: { CHANDELIER_LOCK: '0' }, include: ['test/unit/**/*.test.ts'], testTimeout: 15_000 * slow, hookTimeout: 10_000 * slow } });
