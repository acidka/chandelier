# Chandelier — documentation

Chandelier is an MCP server that lets AI agents work in Adobe Illustrator **fast** (one persistent connection,
~5 ms per call), with **few calls** (batches, one-call checks and finishes) and with **full scripting power** when the
tools aren't enough. The [README](../README.md) is the short tour; this folder is the source of truth.

> Status: **0.13.1** (2027-01-02): npm `chandelier-mcp`, MCP Registry, Claude Code plugin, Cursor plugin, Claude
> Desktop bundle; macOS and Windows; 36 tools (37 with the panel's `events`), among them `scene` (an image → an
> editable vector scene), print checks and trapping, stable error codes, a headless `run` CLI and a written [support policy and 1.0 contract](contract.md); the [Chandelier panel](panel-plan.md)
> (out of experimental since 0.9.0). Releases: [CHANGELOG](../CHANGELOG.md); what's open: [roadmap](roadmap.md).

## Use it

| Doc | What's in it |
|-----|--------------|
| [setup.md](setup.md) | Installing in every client, first-run permissions, settings, logs, troubleshooting, from source |
| [features.md](features.md) | Everything it does, example requests, the tools by group, the speed comparison ([translations](i18n/)) |
| [panel.md](panel.md) | The Chandelier panel for users: what it does, set-up ([translations](i18n/)) |
| [agent-guide.md](agent-guide.md) | How an AI agent should use Chandelier: build, compare with a reference, check, export, recover; `AIA.*` helper reference |
| [Illustrator skill](../plugin/skills/illustrator/SKILL.md) | The Claude Code plugin's skill: the build loop, and the recreate guide split per kind of job (`recreate*.md`) |
| [brand.md](brand.md) | Logo, colours, type, files and how to use them |

## How it's built and where it's going

| Doc | What's in it |
|-----|--------------|
| [plan.md](plan.md) | Goals, principles, architecture, decisions with **pros and cons**, tool catalogue, risks, testing |
| [roadmap.md](roadmap.md) | What's open and next, finished phases and milestones with their exit results, rejected ideas |
| [updating-docs.md](updating-docs.md) | **Instructions for AI agents:** what to update for which change, translations, the checks (`npm run test:docs`) |
| [contract.md](contract.md) | Support policy and the 1.0 contract: what stays the same between releases |
| [ci.md](ci.md) | CI: the workflows, GitHub's machines for every push, the self-hosted Mac runner (live suite before each release), its safety rules and set-up |
| [production-plan.md](production-plan.md) | From pet project to production tool: reliability, observability, security, tokens, pipelines, product, process — priorities and sizes |
| [issue-5-plan.md](issue-5-plan.md) | The field reports of issue #5 (0.8.11 and 0.9.0 on Illustrator 31): each finding with its cause, fix, tests and release (0.8.12, 0.9.0, 0.9.1) |
| [../CHANGELOG.md](../CHANGELOG.md) | What each release added, and the dated log of every change |
| [bugs.md](bugs.md) | Known bugs and unverified parts, with workarounds and fix ideas |
| [recreate-testing.md](recreate-testing.md) | Testing the recreate guide with fresh subagents: reference artboard first, one artboard per test, prompt template, evaluation |
| [windows-plan.md](windows-plan.md) | The Windows version (shipped in 0.2): bridge options, COM details, steps W0–W8, risks, decisions, VM setup |
| [api/](api/README.md) | API reference: the MCP contract (envelope, replies, errors, conventions) and one page per tool with parameters and captured request/response examples; generated from the code |
| [panel-bridge.md](panel-bridge.md) | Answering panel messages from any other agent: the `events` loop, message fields, `say`/`chat_key`, push, JS and Python examples |
| [panel-plan.md](panel-plan.md) | The Chandelier panel (CEP; since 0.5, out of experimental in 0.9.0): chat, selection events, channel wake-up; design, protocol, live trials (P1–P5), limits |
| [logo-plan.md](logo-plan.md) | How the logo and GitHub hero were designed through Chandelier (done 2026-11-22), and what that job found |

## Research and measurements

| Doc | What's in it |
|-----|--------------|
| [research/benchmarks.md](research/benchmarks.md) | Every measurement: per-call latency, the calendar and design-from-image agent benchmarks, the panel, targets |
| [research/illustrator-quirks.md](research/illustrator-quirks.md) | Known Illustrator 29.x failures and how Chandelier handles each one |
| [research/feature-gaps.md](research/feature-gaps.md) | Missing tools, user needs, all known competitors with pros and cons, the order 0.1.x–0.4 followed (2026-11-23; all shipped) |
| [research/photoshop-mcp.md](research/photoshop-mcp.md) | What photoshop-mcp does that we don't: ideas taken onto the roadmap (the four cheap ones shipped in 0.9.1) and ones left out (2026-12-16) |
| [research/adobe-mcp-servers.md](research/adobe-mcp-servers.md) | The InDesign UXP server, adobe-mcp (308 Illustrator tools) and ArtCraft's VectorCraft: ideas taken onto the roadmap, how ArtCraft support could work, what was left out (2026-12-22) |
| [research/print-requirements.md](research/print-requirements.md) | What printers' preflight checks for beyond trapping, what Chandelier covers, the gaps by priority (2026-12-05; shipped in 0.8.5) |
| [research/trapping.md](research/trapping.md) | Trapping: what exists in Illustrator, what was missing, the plan (2026-12-05; shipped in 0.8.4) |
| [research/competitors.md](research/competitors.md) | `ie3jp/illustrator-mcp-server` and Adobe's official MCP (beta): what they do, tool parity map |
| [research/plan-then-run.md](research/plan-then-run.md) | Proposal, on hold: an opt-in mode where the designer approves a whole job once, then it runs at full speed |
| [research/scene-tool.md](research/scene-tool.md) | The `scene` tool's spec (shipped in 0.6): image → editable vector scene, so free-form recreation needs fewer agent rounds |
| [research/scene-plan.md](research/scene-plan.md) | The `scene` tool's implementation plan, owner decisions, findings (F…) and future ideas |
| [research/perfectvector.md](research/perfectvector.md) | `scene` against PerfectVector's public tracer benchmark: harness, baseline, steps P0–P5, shape models (0.7) |
| [research/vectorizers.md](research/vectorizers.md) | Open-source tracers (Potrace, VTracer, Vecto, AutoTrace) against `scene`: what is already in the pipeline, six ideas, what was not taken (2026-11-30) |
| [../bench/README.md](../bench/README.md) | How to run the benchmarks (scripts and saved results) |

## Status legend (used in every doc)

| Mark | Meaning |
|------|---------|
| ✅ | Done |
| 🔄 | In progress |
| ⏳ | To do (planned) |
| ❓ | Needs a decision from the owner |
| 🧊 | Parked / later |
| ❌ | Rejected (kept for the record, with the reason) |

## Doc rules

- `docs/` is the source of truth. Any change to design, tools or process updates the docs in the same change.
- What to update for which change: [updating-docs.md](updating-docs.md).
- Every new doc is linked from this index (unit test `docs`).
- Measurements carry a date and an environment (Illustrator version, macOS, Node).
