# Roadmap

Last updated: 2027-01-02 · Legend: ✅ done · 🔄 in progress · ⏳ to do · ❓ needs decision · 🧊 later · ❌ rejected

Current release: **0.13.0** (2027-01-01). What each release added and the dated log of every change:
[CHANGELOG](../CHANGELOG.md). Known bugs and unverified parts: [bugs.md](bugs.md).

This page keeps what is open and what is next; finished phases and milestones are one row each below; their
checklists are in git history (this file held them in full until 2026-11-27, and the 0.8–0.9 ones until 2026-12-17) and in the changelog.

## Open

### Production grade before 1.0 (owner, 2026-12-15)

The plan with reasons, priorities and sizes: [production-plan.md](production-plan.md); tick items in both places. The
P0 items shipped in 0.9.0 and the P1 items but R3 in 0.10.0 (rows in [Done](#done)).

- [ ] ⏳ P1 item left: R3 two Illustrator versions in one live run. The runner is ready (`test/live-versions.mjs`, used by
  `live.yml`, 2026-12-31): it needs a second Illustrator version installed and open on the release Mac, then
  `node test/live-versions.mjs --min 2` (the other P1 items shipped in 0.10.0)
- [ ] 🧊 P2 items: R5 long-session watchdog, S5 signed panel option, T2 scene cache, F4 pipeline mode, F5 events out,
  P3 results gallery

### Platforms and panel

- [ ] 🧊 (Windows tests on hold, owner 2026-12-23) Live run on the Windows VM of what was merged on 2026-12-23: relink, package,
  `tabs` / `flow`, `menu_command` errors, `path_ops` simplify / blend / flatten. The unit tests pass on Windows in CI; Illustrator in the VM must be usable first
- [ ] 🧊 (on hold, same decision) Windows W1: what a modal dialog (e.g. from `menu_command`) does to the bridge — needs the owner at the VM
  ([windows-plan § 12](windows-plan.md), bug list V2)
- [ ] 🧊 (skipped for 0.9.0, owner 2026-12-16) Run the tests on Windows (owner, 2026-12-11): on Windows 11 x64 + Illustrator 29.5 (the machine of the
  2026-12-10 resize check), the current release from a clean checkout — `npm test`, `npm run test:codex-bridge`,
  `npm run test:live` with the OS bridge and again with `CHANDELIER_TRANSPORT=panel`; results in
  [windows-plan](windows-plan.md) and the CHANGELOG. Closes V3 (panel on x64 Windows) in [bugs.md](bugs.md)
- [ ] ⏳ `CHANDELIER_APP` on a machine with two Illustrator versions installed at once (checked against one install
  per platform)
- [ ] 🧊 macOS bridge: a pre-compiled AppleScript handler (~1 ms per call) — not needed while the MCP round trip is
  ~5 ms
- [ ] ⏳ Cursor plugin (0.9.1): try `plugin/` in a real Cursor (icon, skill, commands, server), then submit it to the
  Cursor Marketplace; check the one-click `npx` install on Windows

### Several documents at once (owner, 2026-12-31)

- [x] ✅ `doc` on every call (`src/tools/doc.ts`, 0.12.0): agents that share one server each work in their own document
- [x] ✅ Live run of `test/live-parallel-docs.mjs` (2026-12-31, macOS): two documents built, saved and exported at the same time, nothing in the wrong one
- [x] ✅ Field test (2026-12-31): two subagents, a menu and a poster: 86 s at the same time, 196 s one after the other,
  nothing in the wrong document ([benchmarks § 2n](research/benchmarks.md#2n-two-documents-at-once-doc-against-one-after-the-other--2026-12-31))
- [ ] 🧊 Real parallelism: one server per installed Illustrator version (`CHANDELIER_APP`), to try with R3's second version
- [ ] 🧊 Units and pinned artboard per document (`configure` is shared by the session today): when a job needs two units at once

### Recreation and `scene`

- [ ] ⏳ Recreate suite: case 03 waits for a better reference; the owner adds a logo, an illustration, a poster and a
  label (cases live in the git-ignored `tmp/recreate-suite/`)
- [x] ✅ PerfectVector parity (owner, 2026-11-28; done 2026-12-31, 0.12.0): mean match 99.17 % on their 8-image
  benchmark (target ≥ 99.0 %; 0.8.0: 98.81 %; theirs 99.13) with 7 399 anchors (≤ 8 000; theirs 7 751), by render and
  compare (`src/scene/agree.ts`, [journal](research/perfectvector.md#2026-12-31--render-and-compare-parity-reached)).
  Live build the same (`tmp/perfectvector/out/pv-bench-live-agree.ai`). Owner's verdict (2026-12-31): "perfect - best of all times"
- [ ] 🧊 Fox eyes (owner: "not critical"): a brownish JPEG fringe sliver in an ink of its own under each eye, and the
  dark lower eyelid line drawn thinner than the original
- [ ] 🧊 The lemon's lines are drawn thinner than the original and lose their faint tapered tails; a variable-width
  stroke model, later
- [ ] 🧊 Scene speed and quality ideas (analyze is ≤ 2.3 s of 5–11 min runs, so fewer calls first; region-step and
  fitting ideas, ramp hints, render-and-compare) — [scene-plan § 10](research/scene-plan.md#10-future-ideas-speed-and-quality-2026-11-27)

### From other Adobe servers (2026-12-22)

Why and how: [adobe-mcp-servers.md](research/adobe-mcp-servers.md). In suggested order; new options go on existing tools
(tool-list budget below).

- [ ] 🧊 **ArtCraft support** (owner, 2026-12-22): drive VectorCraft, the open-source Illustrator-style editor, with the
  same tools. Spike done 2026-12-23 on 0.27.0: our runtime loads and answers, but `PageItem.uuid` is missing there and
  scripts can't write files headless, so most tools fail
  ([result](research/adobe-mcp-servers.md#spike-result-2026-12-23-not-yet)). Repeat the spike when a release adds
  `PageItem.uuid`; then a `vectorcraft` transport the user picks explicitly (never an automatic fallback), its gaps in
  `status {capabilities}`, a live suite
- [ ] 🧊 InDesign handoff: place an artboard as a linked `.ai`, copy swatches with exact values

### From `ie3jp/illustrator-mcp-server` PRs #67–#92 (2027-01-01)

Ideas gathered from [competitors.md](research/competitors.md) (bugs #88 ICC profile save and #75/#74 paragraph-default
reset fixed directly in the runtime on 2027-01-01). New options go on existing tools (tool-list budget below):

- [x] ✅ `effects`: **warp**, 15 styles (0.13.0, quirk C56)
- [x] ✅ `effects`: **fade**, an opacity mask through a small PDF; a moved one warns and can be made again (0.13.0, quirk C54)
- [ ] 🧊 Fade many items at once from one PDF: each takes ~1.5 s today
- [x] ✅ `create_text` / `edit_text`: world-ready **composer** by itself for Arabic, Hebrew and Indic text, `composer` to override (0.13.0, quirk C55)
- [ ] 🧊 `artboards`: **extract** and **replace** a single artboard (`action: "extract" | "replace"`) for huge
  multi-artboard `.ai` files (edit one artboard in a standalone `.ai`, splice back into a new `.ai` with size / color
  mode / spillover checks and rollback)
- [ ] 🧊 `preflight`: richer text-fit checks — `outside_shape` (text overhanging the filled shape or image directly
  behind it) and `cut_by_clipping_mask`, measuring true glyph bounds via a temporary scratch-doc outline when close to
  a boundary

### Constraints

- **Tool-list budget:** 61.7 of 62.5 KB with `warp`, `fade`, `composer` (2027-01-01); 61.1 KB with `doc` (2026-12-31); 60.3 KB in 0.11.0 (58.6 in 0.10.0; 57.6 with the tool annotations in 0.9.1; 54.8 KB after T1, 2026-12-16): a tool whose description grows long gets a short one in the
  list and its full text in `details` (`status {guide: "<tool>"}`); `CHANDELIER_TOOLS=lean` stays for clients that load every
  schema.

## Future 🧊

- [ ] 🧊 **Generative features** (from photoshop-mcp, 2026-12-16): spike whether scripts reach Illustrator's Firefly
  features (Generative Recolor, Text to Vector Graphic, Generative Shape Fill); tools only if they do
- [ ] 🧊 UXP plugin transport when Illustrator UXP opens to third parties (~Q2 2027 beta, ~Q4 2027 GA);
  [lessons from the InDesign UXP server](research/adobe-mcp-servers.md#lessons-for-our-uxp-transport-when-illustrator-opens-uxp)
- [ ] 🧊 Recording: turn a session's tool calls into a reproducible `.jsx` build script. On hold (owner, 2026-12-05)
- [ ] 🧊 Graphs from data; editing symbol contents. Graphs on hold (owner, 2026-12-05)
- [ ] 🧊 Arm D in the benchmarks: Adobe's official MCP when it ships in the stable app (a field report shows it on
  Illustrator 31.0.0, 47 tools; [competitors](research/competitors.md))
- [ ] 🧊 **Plan-then-run approval mode** — the agent sends a whole job as one plan, the designer approves it once, it
  runs as one undo step ([proposal](research/plan-then-run.md)). On hold (owner, 2026-11-27; again 2026-12-05): built on branch
  `future/plan-then-run`, not merged; open before a merge: a Windows live run (C31), elicitation in real clients, a
  panel card review, scene build / data_merge in approval mode, fingerprint cost at 5 000 items, bug #27

## Done

| Phase / milestone | Finished | Exit result |
|-------------------|----------|-------------|
| Phase 0 — research and transport spike | 2026-11-22 | Persistent JXA bridge 0.7–5.8 ms per call vs 366 ms for ie3; plan, research, benchmark harness |
| Phase 1 — foundation | 2026-11-22 | MCP round trip p50 5.7 ms; 100 `batch` steps in one call (158 ms); `preview` images; Illustrator restart survived; uuids renumber on reopen, one call = one undo step ([verify-assumptions](../test/verify-assumptions.mjs)) |
| Phase 2 — create and edit | 2026-11-22 | Competitor parity for every core tool ([parity map](research/competitors.md#tool-parity-map)); 12-page calendar in 8 calls, 1.3 s, no `run_script` |
| Phase 3 — print and prepress | 2026-11-22 | PDF/X-4 with exact Trim/Bleed boxes (pdf-lib measured); preflight on a real price list without false spot or non-printing warnings; bleed really set on new documents (C18) |
| Phase 4 — agent efficiency | 2026-11-22 | Calendar macro C2: 2.0 min, 17 calls, 0.78 M tokens; server instructions, agent guide, short build loop, slim schemas |
| 🎯 MVP | 2026-11-22 | M2 (design from an image): C2 1.2 min / 11 calls / 0.42 M / 10 of 10, C1 1.5 min / 10 calls / 10 of 10; a client's desk-calendar page approved by the owner |
| Phase 5 — robustness | 2026-11-27 | MRAP retries, crash and hang detection with hints, `status.last_call`, safe restart, Node version guard, debug log, live suites with a document guard, ru_RU tests, the working document |
| 🎯 0.1 release | 2026-11-23 | v0.1.1: npm, Claude Code plugin (M2 through the plugin: 1.1 min, 10 calls, 10 of 10), Claude Desktop bundle |
| Phase 6 — distribution | 2026-11-27 | npm, plugin + marketplace, `.mcpb`, MCP Registry (0.4.1), brand, the owner's production workflow switched over, `CHANDELIER_APP` |
| Phase 7 — Windows ([plan](windows-plan.md)) | 2026-11-24 | 0.2.0: PowerShell/COM bridge, all live suites green on Windows 11 ARM64 + Illustrator 2027; M2 C2w-1 1.5 min, 11 calls, 10 of 10. Open: W1 modal dialog (above) |
| 🎯 0.2.1 — quick wins | 2026-11-24 | Safe restart, debug log, brand/contrast checks, export variants and screen assets, `symbols`, image trace, recipes |
| 🎯 0.3 — production automation | 2026-11-24 | `data_merge` ([D12](plan.md#d12--data-merge-template-copies-not-illustrator-variables--decided-03)), `batch {files}`, `swatches {recolor, import}`, tool profiles ([D13](plan.md#d13--tool-profiles-full-by-default-lean-on-request--decided-03)) |
| 🎯 0.4 — look and print depth | 2026-11-24 | `effects` ([D14](plan.md#d14--live-effects-through-liveeffect-xml--decided-04)), spread traps, output intents, colour conversion, `preview` `differences` |
| 🎯 0.5 — Chandelier panel ([plan](panel-plan.md)) | 2026-11-24 | CEP panel (experimental until 0.9.0): chat, events, channel wake-up; live suite 23/23 through it, fresh agent 3/3 |
| 🎯 0.5.2 — no extra installs | 2026-11-25 | `preview {image}` (no Python/PIL), the recreate method; 0.5.3 added `profile`, `create_path {fit, shade}` |
| 🎯 0.6 — faster free-form recreation | 2026-11-27 | `scene` tool ([D15](plan.md#d15--image--scene-node-side-pipeline-stacked-shapes-batch-build--decided-06-owner-2026-11-26), [scene-plan](research/scene-plan.md)), brief replies by default ([D16](plan.md#d16--smaller-replies-field-projection-brief-by-default--decided-2026-11-27)), fewer turns, the recreate guide split per kind of job; 0.6.1: better `analyze`, working document, reply image budget. Open items above |
| 🎯 0.7 — cleaner `scene` vectors ([perfectvector.md](research/perfectvector.md)) | 2026-11-29 | PerfectVector benchmark (8 images): anchors 19 118 → 8 324, match 96.82 → 98.04 % (theirs 7 751, 99.13 %); sub-pixel edges, one shape per ink group, tuned joints, shape models (leaf, quad, band, capsule, rounded, knob, stroke; parts as one joined outline — bakery crop 260 → 209 anchors); analyze on a worker pool, 30.6 s for the 8 images as before the models ([benchmarks § 2l](research/benchmarks.md#2l-scene-analyze-time-worker-pool--2026-11-29)). Open: parity goal, stalk 11, visual defects (above) |
| 🎯 0.7.2 — the skill for every agent | 2026-12-01 | `status {guide}` and the resources `chandelier://skill/<name>` serve the Illustrator skill to Codex, Cursor and other clients; `npx chandelier-mcp install-skill` copies it into an agent's skills folder |
| 🎯 0.8 — fewer visible defects, print products | 2026-12-03 | PerfectVector benchmark: match 98.81 %, 7 399 anchors, own-path defects 1 583 (the 0.8 targets met; steps 1–15 in [perfectvector.md](research/perfectvector.md)); the six open-source tracer ideas tried ([vectorizers.md](research/vectorizers.md#results-2026-12-02)); `print-products` guide and recipe (34 products in 0.8.1), field test with fresh agents 4 of 4 approved |
| 🎯 0.8.4 — trapping ([research](research/trapping.md)) | 2026-12-05 | `path_ops {op: "trap"}` with Illustrator's own Trap on a "Traps" layer, `black` overprint and keep-aways, `preflight {trap}`, `black_knockout`, `rich_black`, `/Trapped` in the PDF; live `test/live-trap.mjs` |
| 🎯 0.8.5 — print checks ([research](research/print-requirements.md)) | 2026-12-05 | `preflight` ink limit, finishing plates, reversed, safe area, tints, multi-ink, duplicate spots, image profiles, barcodes; `barcode` recipe; printer's marks, saddle-stitch imposition, separations view |
| 🎯 0.8.7–0.8.9 — the panel grows up | 2026-12-12 | Light/dark skin, CJK input, conversations, image attachments, nine languages, local assistants and the Codex bridge, opens at launch (also on Illustrator 31); API reference with captured examples (contributors: PR #1, #4) |
| 🎯 0.8.10–0.8.12 — field reports (#5) | 2026-12-15 | Command receipts (`call`, `status {call}`, `key`), `batch {expect_doc, timings}`, unreadable fonts, JSON-safe truncation, localized PDF presets, `missing_glyph`, ES3 check, retry breaker ([issue-5-plan.md](issue-5-plan.md)) |
| 🎯 0.9.0 — production basics ([plan](production-plan.md)) | 2026-12-16 | P0 done: stable error codes with `ran`, `doctor`, short tool descriptions (T1: 62.5 → 54.8 KB), CI on the self-hosted Mac as the release gate with the live suite, CONTRIBUTING / SECURITY / issue templates, breaking-change markers; panel out of experimental (R6 Windows x64 run skipped); bug #44 fixed; confirmed on Illustrator 31 `zh_CN` by the #5 reporter (2026-12-17) |
| 🎯 0.9.1 — for MCP clients | 2026-12-17 | From photoshop-mcp: tool annotations, `next` in errors, update notice, one-click install for Cursor and VS Code and a Cursor plugin; #5 re-test fixes (malformed ref `E_ARGS`, `{ok:false}` step `E_SCRIPT`); all 24 macOS live suites green |
| 🎯 0.10 — toward 1.0 | 2026-12-17 | From photoshop-mcp: MCP prompts per recipe, `status {capabilities}`, `fonts {install}`, `preview` as an MCP App. Pre-1.0 P1 ([plan](production-plan.md)): server/panel compatibility test (R4), opt-in call log (O3), job budget in the live workflow (O4), `~/.chandelier` private on Windows by SID and a loopback-only panel socket (S2), write lock per document (F1), `batch {dry_run}` (F2), `chandelier-mcp run` (F3), `chandelier-mcp try` (P2), support policy and 1.0 contract with a snapshot test ([contract.md](contract.md), D2, D3). #5 leftovers: `duplicate_items {to_document}` (B11), `place {max_ppi}` (B10), one `status {call}` shape. R3 left |
| 🎯 0.11 — print and layout jobs | 2026-12-23 | From other Adobe servers ([notes](research/adobe-mcp-servers.md)): `documents {package}`, relink, `tabs` and `flow`, `path_ops` `simplify` / `blend` / `flatten`, `menu_command` names, object-model lint; one text object for several lines (owner). Windows live run on hold |
| 🎯 0.12 — several documents at once | 2026-12-31 | `doc` on every call ([D17](plan.md#d17--several-documents-at-once-doc-on-the-call--decided-owner-2026-12-31)); `scene` render and compare: PerfectVector's benchmark 98.81 → 99.17 % (theirs 99.13); the live runner for several Illustrator versions; quiet tests |
| 🎯 0.13 — looks and right text | 2027-01-01 | From `ie3jp` PRs and issues: `effects` warp and fade, the world-ready composer for Arabic, Hebrew and Indic text; before it, 0.12.2: ICC profiles kept on save, gradient stops in place, paragraph resets that stick |

## Rejected ❌

- ❌ **Forking the competitor** — its per-call design is the bottleneck; see [plan D8](plan.md#d8--fork-the-competitor-or-build-fresh--decided-build-fresh-borrow-knowledge)
- ❌ **Native C++ plugin** for v1 — too heavy for the gain; ExtendScript covers almost everything
- ❌ **GPU compute via gpu.js** (2026-11-27) — native `gl` dependency (fails on Node 23+), float32 kernels, slower than plain JS for simple per-pixel passes; the scene's analyze is ≤ 2.3 s of a 5–11 min run — [scene-plan § 10](research/scene-plan.md#10-future-ideas-speed-and-quality-2026-11-27)
- ❌ **Temp files for params/results** — inline JSON in the Apple event is faster and leaves nothing behind
- ❌ **TOON reply encoding** (2026-11-27) — can be larger than minified JSON on nested replies and needs a format note in every request; brief replies drop data instead ([plan D16](plan.md#d16--smaller-replies-field-projection-brief-by-default--decided-2026-11-27))
