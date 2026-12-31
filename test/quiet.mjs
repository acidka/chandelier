// Quiet live suites (owner, 2026-12-31): agents read this output, so passed checks and progress lines are not printed;
// failures, skips, refusals, notes and each suite's last line are. CHANDELIER_TEST_VERBOSE=1 (or SHOW=1) prints all.
// A list of what to hide, not of what to show: a line nobody thought of is printed.
const HIDE = /^\s*(ok\s|tools: |— |… |renders: |files in |in front at start|run_script round trip|in-flight call answered|foreground after save\/export|=== Illustrator )/;
export const hidden = (line) => HIDE.test(line) && !/FAIL|ERR\b|✗/.test(line);

if (!process.env.CHANDELIER_TEST_VERBOSE && !process.env.SHOW) {
  const log = console.log.bind(console);
  console.log = (...a) => { if (!hidden(a.join(' '))) log(...a); };
}
