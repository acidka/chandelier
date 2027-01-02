# Rules for agents working in this repo

## Priority 1: ALWAYS keep ALL docs up to date (owner, 2026-12-31)
**Required for every change, with no exceptions. Work whose docs are out of date is not done:** don't report it as finished,
commit it or release it. Update the docs in the same change, without being asked. **What to update for which change, step by
step: [docs/updating-docs.md](docs/updating-docs.md)** — open it for every change. Before saying "done", run `npm run test:docs`
and go through this list:

1. **Search for what changed.** `git grep` the old name, number, version, behaviour and "not released yet" / "not run yet"
   wording in every `*.md`, and fix each hit (dated log and release rows stay as they were).
2. **What users and agents read:** `README.md`, `docs/features.md` and `docs/panel.md`, each with its 8 translations, `docs/setup.md`, `docs/agent-guide.md`, the skill
   (`plugin/skills/illustrator/`), the server's `INSTRUCTIONS` (`src/server.ts`), `docs/README.md`.
3. **API reference:** `docs/api/` (params, examples, generated pages, contract).
4. **State of the project:** `docs/roadmap.md`, `docs/plan.md`, `docs/production-plan.md`, `docs/bugs.md`, `docs/research/`
   (measurements), and a row at the end of the log in `CHANGELOG.md`.
5. **How to work here:** this file's commands and rules, `CONTRIBUTING.md`, `docs/ci.md`.
6. **Results that come later** (a live run, a release, the owner's verdict) go into the docs as soon as they are known.

The details of each are in [Rules](#rules) below.

## What this is
**Chandelier** (люстра — Ukrainian slang for Illustrator): an MCP server that drives Adobe Illustrator fast: a persistent bridge (JXA `src/bridge/bridge-mac.js` on macOS, PowerShell/COM `src/bridge/bridge-win.ps1` on Windows, picked in `src/platform.ts`), an
ExtendScript runtime loaded once into Illustrator (`src/runtime/core.jsx` + one module per tool family, sent as one source; `$.global.AIA`), ready builders in `src/recipes/` (`run_script {recipe}`), and a
TypeScript MCP server (`src/`, built to `dist/`), a CEP panel for events and chat (`src/cep/`, opt-in `CHANDELIER_TRANSPORT=panel`; `codex-bridge`
runs Codex CLI on panel messages, `src/codex-bridge.ts`), packaged for npm (`chandelier-mcp`), as a Claude Code plugin
(`plugin/`; the same folder is a Cursor plugin, `plugin/.cursor-plugin/`) and as a Claude Desktop bundle (`scripts/build-mcpb.mjs`). Plan and decisions: `docs/plan.md`. Open work: `docs/roadmap.md`. History: `CHANGELOG.md`.

## Commands
Use Node ≥ 22.15 (if `node` on your PATH is older, run a newer one by its full path).

```sh
npm run build       # tsc + copy bridge/runtime into dist/
npm test            # unit tests (no Illustrator needed)
npm run lint:jsx    # ES3 lint of the runtime and the recipes; property names against Illustrator's object model (scripts/illustrator-names.txt; --names <omv.xml> rewrites it)
npm run typecheck
npm run test:docs   # after npm run build; docs only: links, index, version, counts, translations, API pages, contract
npm run test:live   # needs a running Illustrator; works only in a document it creates (live, live-edit.mjs, live-print.mjs, live-release.mjs)
node test/live-checks.mjs         # 0.2.1: preflight {tokens, contrast}, export variants and screen assets, symbols, path_ops trace, recipes
node test/live-versions.mjs [--min 2]  # after npm run build: test:live on each Illustrator version that is open (R3)
npm run test:codex-bridge  # after npm run build; fake panel and Codex process, no Illustrator needed
node test/live-layout.mjs         # multi-artboard spacing/bleed, batch step artboard, AIA.at, non-printing renders
node test/live-finish.mjs         # documents new {units}, preview {more, preflight, info}, documents save {export, close}
node test/live-release.mjs        # 0.1: preview region from an artboard, SVG clipped to the artboard, low_contrast (also in test:live)
node test/live-bugs-1127.mjs      # bugs #16-#26: step frames + note, preview frame/grid, preflight scope, layers, gradients, issueItems
node test/live-look.mjs           # 0.4: effects (warp, fade), trap_stroke, convert, output intent, preview differences (ONLY=effects|print|diff)
node test/live-trap.mjs           # trapping: preflight {trap}, black_knockout, rich_black, path_ops trap → Traps layer (SHOW=1)
node test/live-print-checks.mjs   # print checks: ink_limit, special_plate + modify_items overprint, reversed, unsafe, tint, multi_ink, spot_duplicate, X-1a warning, image_profile, export marks (SHOW=1)
node test/live-barcode.mjs         # barcode recipe: QR/EAN/UPC drawn, PNG export read back by Apple Vision; preflight barcode
node test/live-plates.mjs          # preview {plate}: separations (overprint kept, spot as process), coverage (SHOW=1)
node test/live-impose.mjs          # export {impose: "saddle", marks}: 8-page booklet → 4 sheet sides (SHOW=1)
node test/live-issue5.mjs         # issue #5 (0.8.12): unreadable fonts, JSON-safe truncation, clipped ungroup, PDF preset, PNG alpha, blank export, point text past the artboard, data_merge warnings, preflight missing_glyph, ES3 check, retry breaker
node test/live-090.mjs            # 0.9.0: error code/ran, guide <tool>, find_items filters, place ppi/cover (bug #44), contour, check_doc, max_width
node test/live-menu-command.mjs   # menu_command: a wrong name's error with the nearest known ones (quirk C45)
node test/live-parallel-docs.mjs   # doc on every call: two documents built, saved and exported at the same time from one server (SHOW=1: time)
node test/live-relink.mjs         # modify_items {link}: file or folder, "file:" refs, broken links by their old name (quirk C46)
node test/live-package.mjs        # documents {action: "package"}: copy + Links/ + Report.txt, locks kept, original untouched
node test/live-tabs-threads.mjs   # tabs (tab stops, leaders) and flow (threaded frames), reads of threaded text (quirk C47)
node test/live-actions.mjs        # path_ops simplify, blend, flatten (one-step actions, quirk C48): spots, overprint and plates kept (SHOW=1)
node test/live-one-text.mjs       # a text built line by line: create_text warning, preflight split_text, edit_text {join} in place (SHOW=1)
node test/live-010.mjs            # 0.10, #5 leftovers: duplicate_items {to_document} (B11), place {max_ppi} resampling (B10)
node test/live-production.mjs     # 0.3: data_merge, batch {files}, swatches recolor/import (temp files only)
node test/live-print-products.mjs # print-product recipe: cards, booklet ×4, tri-fold, calendar, banner 1:10, contour sticker, sheet
node test/live-restart.mjs        # quits (Windows: kills mid-call) + relaunches Illustrator (refuses if documents are open)
node test/live-safe-restart.mjs   # status {restart}: refused while unsaved, else relaunch + reopen (refuses if documents are open)
node test/verify-assumptions.mjs  # uuid / undo / 5 000-object scan checks (roadmap 1.6)
npm run bench       # micro benchmark A/B/C
npm run build:mcpb  # Claude Desktop bundle → build/chandelier-<version>.mcpb
scripts/windows/make-x86-vm.sh <iso>  # on the Mac: unattended Windows 10 x64 VM (Parallels x86 emulation) for live tests
scripts/windows/connect-vm.sh     # on the Mac, once: Parallels VM → SSH for the agent (key in tmp/windows-vm/; runs setup-vm.ps1 in the VM)
ssh -F tmp/windows-vm/ssh_config win  # into the Windows VM (docs/windows-plan.md § 11)
node test/live-w1-bridge.mjs      # Windows, desktop session (run-interactive.ps1): bridge latency, script size, Unicode, errors (W1)
node test/live-w1-activate.mjs    # Windows, desktop session: save/export with Illustrator in the background (W1)
node test/live-activate-mac.mjs   # macOS: save/export with another app in front (A10); shows which calls bring Illustrator up
node test/live-working-doc.mjs    # macOS: the user switches documents between calls → the next call goes back to the working one
scripts/windows/run-interactive.ps1  # over SSH: run a command in the VM's desktop session (live tests need it)
node test/live-scene.mjs           # scene tool: analyze → build → undo/redo → rebuild with hand work → refine → part crop (own document); REPLY=brief for the default reply mode
node bench/scene-bench.mjs <image>  # scene timings and payload; bench/scene-headroom.mjs <image> [crop] [roi]: error per pipeline stage
claude plugin validate plugin     # Claude Code plugin (plugin/: manifest, skill, commands); marketplace in .claude-plugin/
node scripts/contract.mjs [--write]  # D3: what this build breaks in docs/api/contract.json (tools, params, types, error codes); --write after an addition
node scripts/api-docs.mjs         # API reference docs/api/*.md from the tool schemas + params.json + examples.json (after npm run build; --check)
node scripts/api-examples.mjs     # re-capture docs/api/examples.json from Illustrator (own scratch document; PANEL=0 without the panel)
node scripts/compat-snapshot.mjs  # after a release: the released panel + panel transport into test/fixtures/compat (unit test compat, R4)
node scripts/schema-size.mjs      # size of the tool list agents re-read on every request (budget: unit test)
node scripts/job-budget.mjs [--check]  # tokens and time of a typical job on a real Illustrator (O4; --check against bench/job-budget.json, run by live.yml)
node scripts/reply-size.mjs       # reply sizes, configure reply "full" vs "brief" (after npm run build; exit 1 if a brief shape drifts)
node dist/index.js try [--launch]  # first-run check (P2): a test card in a new document, preview, preflight (leaves it open)
node dist/index.js run job.json    # a job without an MCP client (F3): batch args / steps / {tool, args}; --dry-run, --key, --launch; exit 0/1/2/3/4/64
node dist/index.js doctor          # report for bug reports: Node, Illustrator (never launched), panel, PlayerDebugMode, protocol, settings
node dist/index.js install-skill --dir <p>  # copy the Illustrator skill into an agent's skills folder (Codex by default; --uninstall)
node scripts/cep/install.mjs --link  # dev-install the Chandelier panel (CEP) into Illustrator; --debug (DevTools :8098), --uninstall (docs/panel-plan.md)
CHANDELIER_TRANSPORT=panel npm run test:live  # the live suite through the panel (open Window > Extensions > Chandelier first)
claude --dangerously-load-development-channels server:<name>  # with CHANDELIER_CHANNEL=1 on that server: panel chat wakes the session (docs/panel-plan.md)
```

## Rules
- **Tests are quiet** (owner, 2026-12-31): they print only failures, skips, warnings and one summary line. A new suite uses
  `test/live-lib.mjs` (or imports `test/quiet.mjs`) and starts passed lines with `ok `; measurements and renders print
  only with `SHOW=1`. All output: `CHANDELIER_TEST_VERBOSE=1`, `npx vitest run --reporter=verbose --silent=false`.
- **Docs are always current** ([priority 1](#priority-1-always-keep-all-docs-up-to-date-owner-2026-12-31)). Any change to design, tools or process updates the docs in the same commit
  (tick or remove the roadmap item, add a row at the end of the development log in `CHANGELOG.md`, keep tool tables
  in `docs/plan.md` true). A release adds a row to the releases table in `CHANGELOG.md` and sets version and date in the Status line of the 9 READMEs (what is new stays in the CHANGELOG); a release that
  changes something callers depend on ends its row with "⚠ Breaking: …" (until 1.0; D4).
- **Release order.** Bump every manifest (package.json, `src/version.ts`, plugin.json, marketplace.json, server.json,
  the panel manifest, the Cursor plugin's `plugin/.cursor-plugin/plugin.json` and `plugin/mcp.json`) and the exact version in `plugin/launch.mjs` (unit test `release-meta`), push `develop`, then
 push the tag `vX.Y.Z` on the release commit: `.github/workflows/release.yml` waits for `ci` to pass on that commit
 and for the live suite on the self-hosted Mac (open Illustrator there first; [docs/ci.md](docs/ci.md)), checks the tag against the manifests,
 tests, publishes to npm (trusted publishing, no token), creates the GitHub release with the `.mcpb` (notes:
 `scripts/release-notes.mjs`, the CHANGELOG row), publishes GitHub Packages and the MCP Registry, and only then
 fast-forwards `main` to the tag — npm has the version **before** `main` does, since the plugin on `main` starts that
 exact version. After the release, `node scripts/compat-snapshot.mjs` (commit on `develop`): the unit test `compat` then runs
 this build against that release's panel and server. By hand (fallback): the owner publishes to npm, then push `main`, tag, GitHub release with the `.mcpb`
 (that runs `github-packages.yml`), `mcp-publisher publish`.
- **The API reference is ALWAYS current.** Any change to a tool — a parameter added, renamed or removed, its type,
  range or default, the description, the reply shape, the errors — updates [docs/api](docs/api/README.md) in the same
  commit: the meaning in `docs/api/params.json`, the examples (`node scripts/api-examples.mjs` re-captures them; add
  calls for a new tool or option there), then `node scripts/api-docs.mjs`. A new tool, parameter, enum value or error code also rewrites the contract snapshot (`node scripts/contract.mjs --write`, [docs/contract.md](docs/contract.md)); a removal, rename or type change is a break (D4 marker). Changes to the transport, the reply
  envelope, errors or conventions update `docs/api/README.md` by hand. Unit test `api-docs` fails when they drift.
- **The README is the project's face: keep it short.** Details go to `docs/features.md`, `docs/setup.md` and
  `docs/panel.md`. When status, numbers, tools or install steps change, update it too; every number in it comes from
  `docs/research/benchmarks.md`. Its translations (`README.<lang>.md`: uk, zh-CN, ja, ko, es, pt-BR, de, fr) and those of
  the features and panel pages (`docs/i18n/<lang>/`) follow in the same commit; setup, panel set-up and everything else
  are English only. Unit test `readme-translations`: release, badges, images, anchors, bullets, tools.
- **Client files never enter git.** Real jobs, their reference images and outputs live in the git-ignored `tmp/`;
  docs describe them without client names, text or images.
- **Runtime is ES3.** `var` only; no arrows, `let/const`, template strings, trailing commas, `Array#map/forEach/indexOf`,
  `JSON`, `Object.keys`, `String#trim`; bracket nested `?:` (quirk B9). `npm run lint:jsx` must pass; an "unknown property" is a misspelling, or a name Illustrator doesn't have.
  Runtime regexes stay ASCII-only (B6); keep the runtime file ASCII (escape as `\uXXXX`).
- **Never read `ParagraphStyle.characterAttributes`** (crashes Illustrator, B1). Write a style's paragraph attributes
  only through the style held in a variable (`var st = …getByName(n); st.paragraphAttributes.x = v`, C24).
- Don't name runtime options `reflect`, `watch`, `unwatch` or `toSource`: every ExtendScript object already has them (C13).
- **Never touch documents you didn't create** in tests or benchmarks; close scratch documents without saving.
- Never auto-launch Illustrator (only `status {launch:true}`).
- Coordinates in every tool: artboard top-left origin, y grows down, session `units` (see `docs/plan.md` D5).
- Measurements in docs carry a date and environment (Illustrator version, macOS, Node).
- **Every artboard of a benchmark or test document is labelled** (reference, baseline, each run or arm): a point
  text just above it on a locked, non-printing layer "Version labels" — run · method · time · tool uses · tokens · rmse,
  plus the owner's verdict once given; a provisional "· running" label when the artboard is added
  ([recreate-testing.md](docs/recreate-testing.md) step 2).
