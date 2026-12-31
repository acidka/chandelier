# Production-grade plan

Started 2026-12-15 (after 0.8.11). Goal (owner): Chandelier is a production tool people can run a business on, not a
pet project. Target (owner, 2026-12-15): this upgrade ships as **0.9.0**. **Status (2026-12-17): the P0 items shipped in
0.9.0 (R6 skipped); 0.9.1 added tool annotations, `next` in errors and an update notice; 0.10.0 shipped the P1 items but R3 (0.10.1: the `fonts.skipped` rename from #5; 0.11.0: package, relink, tabs and flow, not from this plan). Open: R3 before 1.0,
the P2 items after it.** This page lists what that takes, by area, with a priority and a rough size. The open items are also in
the [roadmap](roadmap.md#production-grade-before-10-owner-2026-12-15); tick them there and here together.

Priority: **P0** do next · **P1** before 1.0 · **P2** after 1.0. Size: **S** ≤ 1 day · **M** a few days · **L** a week or more.

## Where it stands now (2026-12-25, 0.11.2)

- CI is green and gates releases: unit tests on every push to `develop` (GitHub's macOS and Windows machines),
  and the live suite on the self-hosted Mac before a tag publishes. 625 unit tests (also on Windows in CI); 32 live suites on macOS; the typical-job budget (O4) checked before each release.
- `SECURITY.md`, `CONTRIBUTING.md`, issue and PR templates, Dependabot, breaking-change markers in the release notes.
- Every error is JSON with a stable `code` (24 with `E_LOCKED`), `ran` and, for most codes, `next`; `doctor` prints a bug-report
  summary; the opt-in call log (O3) since 2026-12-17.
- The panel is out of experimental; still unsigned (`PlayerDebugMode`) and not run on x64 Windows (V3, R6 skipped).
- Tool list 60.3 of 62.5 KB (61.1 on `develop` with `doc`, 2026-12-31).
- Support policy and the 1.0 contract written ([contract.md](contract.md)); `docs/api/contract.json` + unit test `contract` catch a break.
- Left before 1.0: R3, two Illustrator versions in one live run (runner ready; only one installed on the release Mac).

## Where it stood when the plan started (2026-12-15)

Strong already:

- 481 unit tests; 264 live checks that pass through the OS bridge and through the panel (Illustrator 29.1, macOS).
- An API reference generated from the tool schemas, with examples captured from Illustrator; a unit test fails when
  they drift. Tool-list and reply-size budgets are unit tests too.
- Releases publish from a tag: npm with provenance (trusted publishing), GitHub release with the `.mcpb`, GitHub
  Packages, MCP Registry; `main` moves only after npm has the version.
- Command receipts, `expect_doc`, the unsaved-document guard and the B1 style-read guard protect users' work.

What still reads as a pet project:

- CI on `develop` is red: the macOS job has been cancelled without a failing step (2026-12-12, 2026-12-15). Live
  tests run only when someone runs them by hand.
- No `SECURITY.md`, `CONTRIBUTING.md`, issue or PR templates, Dependabot.
- No logs: a bug report depends on what the user remembers. Errors are text only, so pipelines match on wording.
- The panel is experimental, unsigned (needs `PlayerDebugMode`) and has never run on x64 Windows (V3).
- The tool list is at its budget (62.3 of 62.5 KB): every new option now costs a trim elsewhere.
- No written support policy or API contract: a reply shape change (the call id went from number to string in 0.8.11)
  is not marked as breaking anywhere.

## 1. Reliability

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| R1 | ✅ **Green CI as a release gate** (2026-12-16). Cause: GitHub's arm64 macOS pool never assigned the job ("not acquired by Runner … capacity constraints", every cancel since 2026-12-03); macOS `ci` moved to the self-hosted Mac for pushes (since 2026-12-23: GitHub's Intel Macs), and `release.yml` publishes only after `ci` passed on the tagged commit ([ci.md](ci.md)) | A red CI that everyone ignores hides real failures | P0 | S |
| R2 | ✅ **Self-hosted live runner** (2026-12-16): the owner's Mac (`chandelier-mac`) runs `npm run test:live` (OS bridge, then the panel when open) on each release tag and the release waits for it; never for pull requests ([ci.md](ci.md)) | Today "tested live" means "someone remembered" | P0 | M |
| R3 | 🔄 (runner ready 2026-12-31, `test/live-versions.mjs`; waits for a second version on the release Mac) **Two Illustrator versions** (29.x and 31.x) in the live run | Issue #2 was 31-only and could only be confirmed by the reporter | P1 | M |
| R4 | ✅ (2026-12-17, unit test `compat` against 0.9.1; snapshot `scripts/compat-snapshot.mjs`) **Server/panel compatibility test**: old server + new panel and the reverse at `protocol: 1`, in CI with the fake panel | Staged upgrades (issue #5) rely on it; today only a user report covers it | P1 | S |
| R5 | **Long-session watchdog**: opt-in save-and-`status {restart}` at a pause once the session passes the C30/C35 thresholds | Long sessions crash Illustrator and lose work; today we only warn | P2 | M |
| R6 | ⏭ skipped for 0.9.0 (owner, 2026-12-16) **Windows x64 run** (roadmap item, closes V3) | Half the market; the panel has never run there | P0 | M |

## 2. Observability

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| O1 | ✅ (2026-12-16, `src/doctor.ts`) **`chandelier-mcp doctor`**: Node, Illustrator running and version, panel installed / linked / its version, `PlayerDebugMode` per CSXS, `panel.json` pid alive and `started`, starter present, server↔panel protocol, recorded `bridge-launch.json` entry exists. Prints a report to paste into an issue | Issue #5's user built this themselves; every bug report needs it | P0 | S |
| O2 | ✅ (2026-12-16, `src/errors.ts`; 23 codes, 24 with `E_LOCKED` in 0.10, `ran` in 0.9.0, `next` in 0.9.1) **Stable error codes**: every error gets `code` (`E_TIMEOUT`, `E_BRIDGE`, `E_UNSAVED_GUARD`, `E_STYLE_READ`, `E_EXPECT_DOC`, `E_REF_NOT_FOUND`, `E_ARGS`, `E_KEY`…) next to its text; listed in `docs/api/README.md` | Pipelines match on wording today; codes are the base of a stable API | P0 | M |
| O3 | ✅ (2026-12-17, the existing `CHANDELIER_LOG_FILE`, fitted to this) **Opt-in local log**: `CHANDELIER_LOG=<file>` (JSON lines: time, tool, call id, ms, outcome, error code, transport; never arguments or document text) | Lets a user send facts instead of memories | P1 | S |
| O4 | ✅ (2026-12-17, `scripts/job-budget.mjs --check` in the live workflow; a unit test on the fake Illustrator could not build the card) **Per-job token and time numbers in CI**: a "typical job" budget next to the schema budget, so a regression fails the build | Token cost is a product feature for agent users | P1 | M |

## 3. Security and trust

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| S1 | ✅ (2026-12-16, [SECURITY.md](../SECURITY.md); GitHub private vulnerability reporting on) **`SECURITY.md`** with how to report, and a short **threat model**: the panel's 127.0.0.1 socket and token, `run_script` = arbitrary ExtendScript, `codex-bridge` running an agent on document text, `~/.chandelier` files and their modes | Companies ask for it before installing | P0 | S |
| S2 | ✅ (2026-12-17; the Windows ACL by SID, granted before inheritance is removed; checked by unit tests, not yet on a Windows machine) **Panel socket check**: token per panel start (done), `panel.json` and `calls.json` private on Windows too (ACL, not only `0600`), reject non-loopback peers | The socket runs scripts in Illustrator | P1 | S |
| S3 | ✅ (2026-12-16) **Dependabot** for npm and GitHub Actions (`.github/dependabot.yml`, to `develop`); `ci` runs `npm audit --omit=dev --audit-level=high`. Its first run found `cross-spawn` 7.0.x (critical, Windows command injection; under the MCP SDK): the lockfile now has 7.1.2, which the `.mcpb` bundles | Supply chain | P1 | S |
| S4 | npm provenance | Already on (`npm publish --provenance` in `release.yml`) | ✅ | — |
| S5 | **Revisit panel signing** (decided unsigned on 2026-12-12): `PlayerDebugMode` lets *any* unsigned panel load, which company IT will refuse; a signed ZXP as an option next to `install-panel` | Enterprise installs | P2 | M |

## 4. Tokens and performance

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| T1 | ✅ (2026-12-16, owner: short + long) 62.5 → 54.8 KB **Tool-list budget**: make `CHANDELIER_TOOLS=lean` the default for new installs, or split each description into a short part (always sent) and a long part (`tools {name}` / `status {guide}`) | 62.3 of 62.5 KB: no room for new options | P0 | M |
| T2 | **Scene analysis cache on disk** by image hash | Re-runs of the same reference repeat seconds of work | P2 | S |
| T3 | Keep reply-size and schema budgets as CI gates (already unit tests); add the per-job budget (O4) | — | P1 | S |

## 5. Pipelines (issue #5 users)

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| F1 | ✅ (2026-12-17, `src/doclock.ts`, `E_LOCKED`; 2026-12-31: follows `doc`, and covers writes through the lean profile's `tools {call}`) **Write lock per document across processes** (advisory, in `~/.chandelier`): a second writer waits or is refused | Nothing orders two servers' writes today | P1 | M |
| F2 | ✅ (2026-12-17, `src/tools/dryrun.ts`) **`batch {dry_run}` without `files`**: check every step against the current document (refs exist, fonts installed, artboards exist) and change nothing | Catch a bad job before it half-runs | P1 | M |
| F3 | ✅ (2026-12-17, `src/run-cli.ts`) **Headless CLI**: `chandelier-mcp run job.json` runs a batch (with `key`, `expect_doc`) without an MCP client | Print shops and CI jobs want a command, not an agent | P1 | M |
| F4 | **Pipeline mode**: one setting that turns on what a pipeline needs (receipts with keys, no auto-retry of writes, the lock, error codes) | One switch instead of five conventions | P2 | S |
| F5 | **Events out**: export finished, preflight failed, call finished, as a webhook or a JSON-lines file | Pipelines can react instead of polling | P2 | M |

## 6. Product

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| P1 | ✅ (2026-12-16, owner: without R6) **Panel out of experimental** | The most visible part still says "not ready" | P0 | — |
| P2 | ✅ (2026-12-17, `chandelier-mcp try`) **First-run check**: `status {launch}` → sample document → preview, in two minutes, from the README | A new user sees success before reading docs | P1 | S |
| P3 | **Results gallery**: job → result image → tokens / time / tool calls, from `docs/research/benchmarks.md` | Production users buy measured results, not feature lists | P2 | M |

## 7. Process

| | Item | Why | Pri. | Size |
|---|---|---|---|---|
| D1 | ✅ (2026-12-16) **`CONTRIBUTING.md`** (from AGENTS.md: build, tests, docs rules, release order), **issue templates** (bug: versions, transport, `doctor` output; feature), **PR template** with the docs checklist | Outside contributors (PR #1, #4) already exist | P0 | S |
| D2 | ✅ (2026-12-17, [contract.md](contract.md#support-policy-d2)) **Support policy**: Illustrator versions (29.x, 31.x…), macOS and Windows versions, Node ≥ 22.15, how long each stays supported | Users need to know what they can rely on | P1 | S |
| D3 | ✅ (2026-12-17, [contract.md](contract.md#the-contract-d3), snapshot `docs/api/contract.json` + unit test `contract`; `status {call}` one shape) **1.0 contract**: tool names, reply shapes, error codes (O2) and `protocol` frozen; then minor = features, patch = fixes, a breaking change = major with a migration note | 0.8.x patch releases add features and changed a reply field type | P1 | M |
| D4 | ✅ (2026-12-16: rule in the CHANGELOG header and AGENTS.md; 0.8.11 and 0.8.12 rows marked) **Breaking-change marker** in the CHANGELOG release rows until 1.0 (e.g. "⚠ call ids are strings") | Integrators read release notes | P0 | S |

## Order

**0.9.0** (the production upgrade):

1. R1 green CI as a gate · D4 breaking-change marker · D1 contributing and templates · S1 security policy (all S)
2. O1 `doctor` · O2 error codes · T1 tool-list budget
3. R2 live runner · R6 Windows x64 → P1 panel out of experimental

**0.9.1** (2026-12-17, outside this plan): tool annotations, `next` in errors, update notice, one-click install for
Cursor and VS Code ([roadmap](roadmap.md#done)).

**1.0**:

4. D2 support policy · D3 1.0 contract → release 1.0
5. The rest by demand (pipeline users first: F1–F3)
