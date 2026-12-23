<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> ·
  <a href="#features"><b>Features</b></a> ·
  <a href="#what-you-can-ask"><b>What you can ask</b></a> ·
  <a href="#tools"><b>Tools</b></a> ·
  <a href="#how-it-works"><b>How it works</b></a> ·
  <a href="#status"><b>Status</b></a>
</p>

**Chandelier** is an [MCP](https://modelcontextprotocol.io) server that lets AI agents — Claude Code, Claude Desktop,
Cursor and other MCP clients — work in **Adobe Illustrator**: build print-ready documents, edit them, look at the
result and export. It keeps **one persistent connection** to Illustrator, so a call costs **~5 ms instead of
~330 ms**, and a whole page is built in **one call**. `scene` turns an image into editable vector shapes (inks,
regions, smooth shared edges, leaves and stems drawn as clean shapes) in one call; new in 0.8: cleaner tracing of JPEG
artwork, close to PerfectVector on its own benchmark (98.81 % vs 99.13 % pixel match, with fewer anchors). Also there: a [panel inside Illustrator](#chandelier-panel) where you chat with
the agent about what you have selected.

> *Chandelier* is *люстра* in Ukrainian, and «люстра» is what Ukrainian designers call Illustrator. A project that
> hangs over Illustrator and lights it up for AI agents.

<p align="center">
  <img alt="Demo: Claude builds a 12-page 2027 wall calendar in Illustrator through Chandelier, checks it, fixes the title colours and exports a PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

## Why

Driving Illustrator from an agent used to mean a choice: write ExtendScript files (fast, but blind and fiddly) or
call an MCP server tool by tool (convenient, but hundreds of slow calls). Chandelier is both: typed tools, batches and
a full scripting escape hatch over one fast connection, plus the print features real jobs need.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

Measured with fresh Claude agents on the same jobs (2026-11-22, Illustrator 29.1, Apple M1):

| Job | ExtendScript files | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **Recreate a design from an image** — time | 2.5 min | 5.0 min | **1.2 min** |
| tool calls · input tokens | 16 · 0.81 M | 103 · 3.21 M | **11 · 0.42 M** |
| **12-page calendar from a screenshot** — time | 2.7 min | 21.4 min | **2.0 min** |
| tool calls · input tokens | 17 · 0.94 M | 365 · 13.3 M | **17 · 0.78 M** |
| **Overhead per call** | ~150 ms | ~330 ms | **~5 ms** |

All Chandelier files scored 9–10 of 10 on the quality checklists, with global swatches, paragraph styles and a real
bleed. On the 0.6 build (2026-11-27, one run each) the same jobs took 2.4 min / 0.84 M tokens (design) and 3.4 min /
1.10 M (calendar, the closest match to the reference so far): agents now measure the reference more before they build.
Methods, every run and the caveats (one run per arm for the latest numbers): [benchmarks](docs/research/benchmarks.md).

## Quick start

**Needs:** macOS or Windows 11, Adobe Illustrator 2025 or later, running (tested on 29.1 on macOS and 2027 / 31.0 on
Windows 11 ARM64; 31.0 on macOS confirmed by a production user, [#5](https://github.com/acidka/chandelier/issues/5)), and Node.js 22.15 or later for the Claude Code and `npx` routes.

**Claude Code — plugin (recommended):** the MCP server, an Illustrator skill and the `/ai-preview` and `/ai-preflight`
commands.

```
/plugin install chandelier --marketplace acidka/chandelier
```

On Claude Code older than 2.1.275: `/plugin marketplace add acidka/chandelier`, then `/plugin install chandelier@chandelier`.

**Claude Desktop:** download `chandelier-<version>.mcpb` from the [releases](https://github.com/acidka/chandelier/releases)
and open it (or **Settings → Extensions → Install extension**). It brings its own dependencies and runs on Claude
Desktop's built-in Node.

**Cursor and VS Code — one click:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

The buttons add the server (`npx -y chandelier-mcp`). For the Illustrator skill, the commands and the icon in Cursor,
add the Chandelier plugin: copy the repository's `plugin/` folder to `~/.cursor/plugins/local/chandelier` (a copy, not
a link), then **Developer: Reload Window**. On Windows, if the server doesn't start, use the `cmd /c` config below.

**Any MCP client — server only:**

```sh
claude mcp add chandelier -- npx -y chandelier-mcp            # Claude Code, macOS
claude mcp add chandelier -- cmd /c npx -y chandelier-mcp     # Claude Code, Windows
```

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

On Windows use `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: Windows has only `npx.cmd`, no `npx`
executable. The plugin and the Claude Desktop bundle handle this themselves.

**Codex, Cursor and other agents:** the server alone brings the Illustrator skill too — the agent reads it with
`status {guide: "main"}` (the server instructions say so) or as the resources `chandelier://skill/<name>`. Codex
example: `codex mcp add chandelier -- npx -y chandelier-mcp`. For an agent to pick the skill up by itself, copy it into
its skills folder with `npx chandelier-mcp install-skill` (Codex found automatically; `--dir <skills folder>` for
others; run it again after an upgrade — the server says when a copy is out of date).

Chandelier is also listed in the official [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.acidka/chandelier)
as `io.github.acidka/chandelier`, for clients that install servers from it.

**Check that it works** (Illustrator running): `npx -y chandelier-mcp try` makes a small test card in a new document
in a few seconds and leaves it open (`--launch` starts Illustrator first).

Then ask your agent for something (see [what you can ask](#what-you-can-ask)).

<details>
<summary><b>Setup notes</b>: permissions, Node version, smaller tool list, debug log, doctor, update notice, from source</summary>

- **macOS:** on the first call macOS asks whether your terminal (or app) may control Illustrator. Allow it, or later in
  **System Settings → Privacy & Security → Automation**.
- **Windows:** nothing to allow. Run Illustrator and your MCP client at the same level (both normal, or both "Run as
  administrator"). The first start compiles a small helper (a few seconds); later starts reuse it. Illustrator can't
  save or open files whose path is 260 characters or longer; the server refuses those with a message.
- **Node version:** the plugin and `npx` start the server with the first `node` on your PATH. If that is older than
  22.15 (an old nvm default, for example), the server says so through its `status` tool instead of starting. Install a
  current Node and make it the default (`nvm install 22 && nvm alias default 22`, or `brew install node`), or give the
  full path of a newer `node` as the command, then restart your MCP client.
- **Smaller tool list:** clients that load every tool schema up front can set `CHANDELIER_TOOLS=lean`: the eight tools
  a build uses plus a `tools` tool that lists, explains and calls the rest — about 4.8 k tokens per request instead of
  17.1 k ([benchmarks](docs/research/benchmarks.md#tool-list-size)). A design-from-image run with it scored 10 of 10
  with no extra tool calls ([run](docs/research/benchmarks.md#m2-with-the-lean-tool-profile--2026-11-24-arm-c2-1-run-040)).
  A comma-separated list of tool names works too.
- **Short replies:** every tool result is re-read on each later request, so replies are brief by default. A create
  step lists its first 20 items (2 178 → 271 tokens for 100), `get_items` and `document_info` return a short head, and
  `fields` asks for more ([benchmarks](docs/research/benchmarks.md#reply-size)). `configure {reply: "full"}` or
  `CHANDELIER_REPLY=full` brings back every key.
- **Several Illustrator versions installed:** `CHANDELIER_APP` sends every call to one install — macOS: the app,
  `CHANDELIER_APP="/Applications/Adobe Illustrator 2025/Adobe Illustrator.app"`; Windows: its `Illustrator.exe`.
- **Call log:** `CHANDELIER_LOG_FILE=/path/to/file` appends one JSON line per tool call (time, tool, action, call id, ms,
  ok, error code and `ran`, transport, reply size; never arguments or document text), made to attach to a bug report.
  `CHANDELIER_LOG=debug` writes the same to stderr with the error's first lines, for development.
- **Something not working?** `npx -y chandelier-mcp doctor` checks Node, Illustrator (running, version; never
  launched), the panel (installed, version, `PlayerDebugMode`, open, protocol) and your `CHANDELIER_*` settings, and
  prints a report to paste into a [bug report](https://github.com/acidka/chandelier/issues/new?template=bug.yml).
- **Update notice:** once a day the server asks npm whether a newer `chandelier-mcp` is out (nothing about you is sent);
  `status` and `doctor` say so when it is. `CHANDELIER_UPDATE_CHECK=0` turns it off.
- **From source:**

  ```sh
  git clone https://github.com/acidka/chandelier.git && cd chandelier
  npm install && npm run build      # then point your client at node /absolute/path/to/chandelier/dist/index.js
  ```

</details>

## Features

- **Fast.** One long-lived bridge process and a helper runtime loaded into Illustrator once; each call sends only a
  command and its arguments. `batch` runs up to 1 000 tool steps in one round trip.
- **Short build loop.** Create a document, one batch for swatches and styles, one for content, one check
  (`preview {reference, preflight: true}`), one finish (`documents save {export: [...]}`) — about eight
  calls to Illustrator for a page.
- **Full power when tools aren't enough.** `run_script` runs ExtendScript with a helper library (`AIA.text`,
  `AIA.swatch`, `AIA.at(artboard, …)` …), re-runnable `.jsx` builders with arguments, and ready recipes (print
  product, calendar month, labels sheet, business card, style guide, colour chips, scannable EAN-13 / QR codes).
- **It looks at its work.** `preview` returns an image of an artboard, items or a region. Given a reference image, it
  reports how far the content is shifted or scaled and lists each difference — moved (by how much), missing, extra or
  changed — with the items there. It also looks at image and PDF files itself (size, zoom with a coordinate grid,
  colour samples), so agents don't stop to install Python imaging libraries first. In clients that show MCP Apps, the
  preview also appears next to the chat, with preflight and export buttons.
- **Images to vectors.** `scene` reads an image (or a part of it), finds its inks and regions, fits each shared edge
  once and builds stacked, editable shapes with global swatches in one undo step; edits (merge, recolour, drop, text,
  gradients) and a `refine` pass that compares the build with the image. Edges sit on sub-pixel positions, and shapes
  that look like a leaf, stem, capsule, rounded box or handle are drawn as that shape with few anchors. On
  [PerfectVector's public tracer benchmark](docs/research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 images, 2026-12-02): 7 399 anchors and 98.81 % pixel match in 0.8, from 19 118 and 96.82 % in 0.6
  (PerfectVector: 7 751, 99.13 %). Meant for organic artwork; layouts and type are still built from measurements.
- **Print-ready.** CMYK documents with real bleed, global process and spot swatches, paragraph and character styles,
  PDF/X-4 export with exact trim and bleed boxes and output intents (FOGRA39, GRACoL…), automatic traps (Illustrator's Trap: spread or
  choke where inks meet) and black overprint, colour conversion. `preflight` checks what matters (RGB in CMYK, missing fonts, overset text, hairlines, low-res images,
  white overprint, small black knocking out of colour, untrapped edges, total ink, die lines and finishing plates, small reversed text, the safe area and folds, tints that don't print…), skips non-printing layers, and can check brand rules (allowed colours, fonts, sizes; contrast).
- **Print products, set up right.** Requirements for 34 products — business cards, postcards, flyers, letterhead,
  booklets, tri- and bi-folds, posters, roll-ups, banners, calendars, stickers, sticker sheets, roll labels, door hangers, table tents, perfect-bound covers: trim, bleed,
  safe area, ppi, folds, page counts — and one call that sets each up: named artboards, non-printing guides (safe area,
  folds, spine, wire-o zone, grommets, hidden base) and a `CutContour` die line, a contour around the art if wanted.
- **Production runs.** `data_merge` fills a template from CSV or JSON (`{{name}}` in any text, swapped photos,
  colours, optional parts) into one artboard per row, n-up sheets, or one PDF/PNG per row. `batch {files}` runs the
  same steps over a folder and saves copies. `swatches {recolor}` snaps every colour to a brand palette, also from an
  `.ase` library. Exports per layer set (with and without the dieline) and screen assets at 1x/2x/3x.
  Without an agent: `npx chandelier-mcp run job.json` runs a saved job from a script or CI, with exit codes.
- **Effects and more.** Live, editable effects (drop shadow, glows, round corners, feather, blur, offset, roughen,
  zigzag, transform copies…), symbols, image trace.
- **Safe by design.** Never launches Illustrator unless asked, never touches documents it didn't create or wasn't
  asked to change, removes what a failed call created, retries Illustrator's transient errors, and explains crashes
  and timeouts in plain words (and whether the timed-out call finished).
- **Side by side with you** *(since 0.5; out of experimental in 0.9)*. The [Chandelier panel](#chandelier-panel) puts a
  chat inside Illustrator: select something, write "make this red", and the agent changes exactly that; it can also
  watch your selection and wait for you.
- **Agent-friendly.** Compact responses, conventions sent once in the server instructions, errors that say what to do
  next, and ten ready prompts (slash commands in clients that show them): recreate a design, print
  products, calendars, labels, barcodes, data merge, preflight, traps, export. Errors carry a stable `code`, whether anything ran (so
  a retry is safe or not) and the call to make next; read-only tools are marked so a client can approve them without
  asking. For pipelines: a call id on every script and batch (`status {call}` after a timeout), `key` to run a call
  once, `batch {expect_doc}` to check the document first.

## What you can ask

> Recreate the poster in `poster.png` as an editable CMYK A3 document with a 3 mm bleed, using global swatches and
> paragraph styles, and export a PDF/X-4.

> Make a 2027 wall calendar: 12 A4 landscape pages, Monday first, ISO week numbers, weekends in red.

> Set up a 16-page A5 booklet and a die-cut round sticker for our logo, ready for the print shop.

> Preflight the open document, fix every error, and tell me what you changed.

> Change the brand colour everywhere to `cmyk(100, 60, 0, 10)` and export PNG previews of every artboard.

> Make a certificate for every row of `attendees.csv` and export one PDF per person, named after them.

> Give the product cards a soft drop shadow and rounded corners, then export a PDF/X-4 for a FOGRA39 press.

> Open every `.ai` in `~/jobs/spring`, snap all colours to the swatches in `brand.ase`, and save copies to `~/jobs/out`.

## Tools

36 tools (37 with the panel: `events`); every tool that changes a document can also be a step inside `batch`.

| Group | Tools |
|-------|-------|
| Session and documents | `status` · `configure` · `documents` · `document_info` · `history` |
| Inspect | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| Create | `create_text` · `create_shape` · `create_path` · `place` · `scene` (image → vector shapes) |
| Edit | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| Structure, colour and effects | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| Build | `batch` (also over many files) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| Look, check, output | `preview` · `preflight` · `export` |
| Panel mode only | `events` — what you select and write in the [panel](#chandelier-panel); answers in the panel |

Coordinates in every tool: `[x, y, w, h]` from the artboard's top-left, y down, in the session's units (pt, mm, in
or px). Full catalogue: [plan § 6](docs/plan.md#6-tool-catalogue); parameters, replies and request/response examples of every tool: [API reference](docs/api/README.md); how agents should use them:
[agent guide](docs/agent-guide.md).

## Chandelier panel

A panel inside Illustrator, so you and the agent work on the same document side by side. macOS; on Windows it needs
x64 Illustrator (Illustrator on Windows ARM loads only Adobe's own panels).

- **Chat** — write to the agent from Illustrator. With something selected, "make this red" means the selection: the
  agent gets the item ids with your message and changes exactly those. It answers in the panel; a line under the chat
  shows whether it has read your message, is thinking, or is working in Illustrator. Send with the arrow or ⌘/Ctrl+Enter.
- **Image attachments** — click the image button or paste a screenshot into the message box. Preview it before sending and see it again in the conversation history.
- **Sessions / language** — use `+` to start a separate conversation or **Sessions** to continue an earlier one.
  The panel speaks the README's nine languages (Illustrator's language by default; change it under **Status**).
- **Events** — the agent can see what you select, which document is in front and when you save, and wait for you
  ("select the headline and I'll fix it").
- **Wake-up** — with Claude Code [channels](https://code.claude.com/docs/en/channels) (research preview), a message in
  the panel wakes an idle session; no need to ask the agent to listen first.
- **Codex** — with Codex CLI installed, choose Codex in the panel’s Status tab to start the local bridge. Panel messages
  start a Codex run with the current selection and any attached image. [Codex bridge setup](docs/panel-plan.md#codex-bridge).
- **Other agents** — any MCP client can answer panel messages: a loop over the `events` tool, with examples in
  JavaScript and Python. [Writing your own panel bridge](docs/panel-bridge.md).

**Set up** (Claude Code):

1. `npx chandelier-mcp install-panel`, restart Illustrator, then **Window → Extensions → Chandelier**. After that the
   panel opens by itself whenever Illustrator starts (a hidden starter extension opens it: Illustrator 31 ignores
   the usual auto-open setting).
2. Add the server in panel mode — pick one:
   - *Listening* (any MCP client): `claude mcp add chandelier-panel -e CHANDELIER_TRANSPORT=panel -- npx -y chandelier-mcp`,
     then tell the agent: "I'll write to you from the Chandelier panel."
   - *Wake-up* (Claude Code channels): add `-e CHANDELIER_CHANNEL=1` to that command and always start Claude Code with
     `claude --dangerously-load-development-channels server:chandelier-panel`. Started without that flag, the session
     doesn't receive panel messages (the panel then keeps showing "waiting for the agent").
3. Write in the panel's **Chat** tab. The **Status** tab shows the connection and lets you pause sharing your selection.

After an external display is plugged in or out, CEP on macOS can draw the panel twice too large; since 0.9.0 the panel
notices and reopens itself, keeping an unsent message. If it still looks wrong, close it and open it again from
Window > Extensions > Chandelier.

The panel is unsigned, so the installer allows unsigned panels for your user (Adobe's `PlayerDebugMode`);
`npx chandelier-mcp install-panel --uninstall` removes the panel. Without `CHANDELIER_TRANSPORT=panel` nothing
changes. How it was tested and its limits: [panel plan](docs/panel-plan.md).

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Each tool call becomes one Apple event (macOS) or COM call (Windows) that runs one runtime command; the runtime
reloads itself after Illustrator restarts. In panel mode the same commands go through the panel (~1.6 ms per call,
[benchmarks](docs/research/benchmarks.md#2f-chandelier-panel-05--2026-11-24)),
and the panel pushes what you select and write back to the server. Architecture, decisions with their pros and cons, and the measurements
behind them: [plan](docs/plan.md).

## Status

Current release: **0.10.1** (2026-12-19) on macOS and Windows — npm, MCP Registry, Claude Code plugin and Claude Desktop bundle.

| Release | Date | What it added |
|---------|------|---------------|
| **0.10.1** | 2026-12-19 | From the 0.10.0 field report on Illustrator 31 (#5): `fonts` calls the font entries scripts can't read `skipped` (was `broken`), and the warning says the font still works in Illustrator: "8 font entries skipped (MiSans VF): scripts cannot read them, the font still works in Illustrator." ⚠ Breaking: the `fonts` reply field `broken` is now `skipped` |
| **0.10.0** | 2026-12-17 | Toward 1.0: `chandelier-mcp try` checks a new install in a few seconds (a test card, preview, preflight); `chandelier-mcp run job.json` runs a saved job without an agent, with exit codes for scripts and CI; `batch {dry_run}` checks a job against the document without changing it; two servers no longer write the same document at once (a lease per document); MCP prompts for each recipe; `status {capabilities}` (PDF/X presets, formats, fonts, panel); `fonts {install}`; `preview` as an MCP App view in clients that show one; an opt-in call log (`CHANDELIER_LOG`); `~/.chandelier` private on Windows too, and the panel socket for this machine only. From #5: `duplicate_items {to_document}` copies into another open document, `place {max_ppi}` resamples oversized photos, and `status {call}` has one reply shape. Support policy and the 1.0 contract: [docs/contract.md](docs/contract.md). ⚠ Breaking: a second server writing the same document now waits up to 10 s, then gets `E_LOCKED` (`CHANDELIER_LOCK=0` turns the lock off). |
| **0.9.1** | 2026-12-17 | For MCP clients and pipelines: every tool carries MCP annotations, so a client can auto-approve the read-only ones (`find_items`, `get_items`, `preview`, `preflight`, …); error replies add `next`, the call to make next (`E_TIMEOUT` → `status {call: "…"}`); `status` and `doctor` say when npm has a newer version (one check a day; `CHANDELIER_UPDATE_CHECK=0` turns it off); one-click install for Cursor and VS Code, and a Cursor plugin with the Illustrator skill and commands. From the 0.9.0 re-test on Illustrator 31 (#5): a malformed ref is now `E_ARGS` (was `E_ILLUSTRATOR`), a `run_script` batch step that returns `{ok:false}` is `E_SCRIPT` (was `E_INTERNAL`); the two `status {call}` reply shapes are documented. ⚠ Breaking: those two cases have new codes. |
| **0.9.0** | 2026-12-16 | Production basics: every error is a JSON object with a stable `code` and `ran` (`no` · `maybe` · `yes`), so an agent knows whether a retry is safe; `chandelier-mcp doctor` prints a report for bug reports; tool descriptions are short and `status {guide: "<tool>"}` gives a tool's full reference, which leaves room in the tool list; the Chandelier panel is no longer experimental and reopens itself after a display change; releases wait for CI and the live suite on a Mac with Illustrator. New: `find_items {filled, stroked, clipped, clipping}`, `place {fit: "cover"}` and the effective `ppi` of placed images, `path_ops {op: "contour"}` (cut lines), `run_script` / `batch {check_doc}` (what changed, in item counts), `edit_text {max_width}`. Fixed: images addressed by uuid failed with MRAP (#44). Contribution guide, security policy, issue templates. ⚠ Breaking: every error reply is JSON `{error, code, ran, …}`; plain-text errors are gone. |
| **0.8.12** | 2026-12-15 | Fixes from a field report on Illustrator 31 (#5): fonts that scripts can't read no longer break font lookups; long replies stay valid JSON (`truncated` says what was cut); PDF export picks the installed PDF/X-4 preset on a localized Illustrator; transparent PNGs always have alpha; `preflight` reports characters that have no glyph in their font (`missing_glyph`: empty boxes, or a fallback font); one-colour exports, point text past its artboard and `data_merge` grid cells off the artboard are reported; `path_ops` names the items it replaced; `run_script` refuses code that isn't ES3 before it runs; the same call failing 3 times in a row is refused (`CHANDELIER_RETRY_LIMIT`). ⚠ Breaking: `ungroup` of a clipped group needs `release_clip` (true removes the mask, false keeps the group). |
| **0.8.11** | 2026-12-15 | Command receipts (#5): every `run_script` and `batch` reply carries a `call` id and whether the document has unsaved changes; `status {call}` tells whether a call finished and succeeded, even after a timeout or a lost reply; give a call a `key` and it runs only once (a repeat returns the first reply), logged in `~/.chandelier/calls.json`. `batch {expect_doc}` runs nothing unless the right document is in front; `batch {timings: true}` reports each step's time. The panel's Status tab shows how many connected clients are actually waiting for messages. |
| **0.8.10** | 2026-12-15 | From a field report on Illustrator 31 (#5): in a `batch`, a `run_script` step that returns `{ok:false}` now fails like one that throws, so a guard script as step 1 stops the batch; `status` tells whether calls go through the panel or the OS bridge, with the panel's version; `panel.json` records when the panel started, so a file left by a crash is easy to spot; `install-panel` warns when it would point the panel at a temporary copy. Docs: checking `status` before retrying a write after a timeout, several clients side by side, and when the panel opens by itself (the first time Illustrator comes to the front). |
| **0.8.9** | 2026-12-12 | Panel (contributed by ChiayenGu, PR #4): snapshots pause during mouse drags and while the Windows colour picker is open, so hand edits and colour previews aren't interrupted; choose which local assistant answers the chat (Automatic, Codex, Claude Code) under Status; Chinese typing comes back after switching windows on Windows. The panel opens by itself when Illustrator starts, also in Illustrator 31, which ignores the usual auto-open setting (#2). Docs: an [API reference](docs/api/README.md) for every tool, with parameters, errors and request/response examples captured from Illustrator, and [Writing your own panel bridge](docs/panel-bridge.md) for agents other than Claude Code and Codex, with JavaScript and Python examples (#3). |
| **0.8.8** | 2026-12-11 | The panel in nine languages: Ukrainian, Japanese, Korean, Spanish, Brazilian Portuguese, German and French join English and Simplified Chinese; Illustrator's language is the default. Tab names no longer overlap on a narrow panel. |

Earlier releases and the dated log of changes: [CHANGELOG](CHANGELOG.md). What's open and next: [roadmap](docs/roadmap.md).

## Documentation

| | |
|---|---|
| [Agent guide](docs/agent-guide.md) | How an agent should build, check and export with Chandelier |
| [API reference](docs/api/README.md) | Every tool: parameters, replies, errors, request/response examples |
| [Plan](docs/plan.md) | Goals, architecture, decisions with pros and cons, tool catalogue, risks |
| [Roadmap](docs/roadmap.md) | What's open and next; finished phases and milestones |
| [Changelog](CHANGELOG.md) | Every release and the dated log of changes |
| [Panel plan](docs/panel-plan.md) | The Chandelier panel: design, protocol, live trials, limits |
| [Panel bridge](docs/panel-bridge.md) | Answering panel messages from your own agent: the `events` contract, JS and Python examples |
| [Benchmarks](docs/research/benchmarks.md) | Every measurement, method and run |
| [Illustrator quirks](docs/research/illustrator-quirks.md) | Known Illustrator failures and how Chandelier handles them |
| [All docs](docs/README.md) | The full index |

## Develop

```sh
npm test            # unit tests, no Illustrator needed
npm run lint:jsx    # ES3 and property-name lint of the ExtendScript runtime
npm run typecheck
npm run test:live   # live suites: need Illustrator running; work only in documents they create
npm run bench       # micro benchmark (ExtendScript files / ie3 MCP / Chandelier)
npm run build:mcpb  # Claude Desktop bundle in build/
node scripts/cep/install.mjs --link --debug        # the panel from this checkout (DevTools on :8098)
CHANDELIER_TRANSPORT=panel npm run test:live       # the live suites through the panel
claude plugin validate plugin   # the Claude Code plugin (plugin/) and its marketplace (.claude-plugin/)
```

How to contribute: [CONTRIBUTING.md](CONTRIBUTING.md); every rule, for people and coding agents: [AGENTS.md](AGENTS.md).
Security: [SECURITY.md](SECURITY.md). Supported versions and what stays stable between releases:
[docs/contract.md](docs/contract.md). CI and the release gates: [docs/ci.md](docs/ci.md).

## Contributors

Thanks to [ChiayenGu](https://github.com/ChiayenGu) for the panel redesign, sessions, image attachments, CJK input, light/dark skin,
Simplified Chinese and the Codex bridge ([#1](https://github.com/acidka/chandelier/pull/1)), and for keeping the panel out of canvas drags and the color picker,
the assistant choice in Status and Windows IME focus ([#4](https://github.com/acidka/chandelier/pull/4)).

Thanks to [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) for testing on Illustrator 31 and running Chandelier in a production pipeline: their reports, measurements and
ideas led to the panel starter ([#2](https://github.com/acidka/chandelier/issues/2)), the panel bridge guide ([#3](https://github.com/acidka/chandelier/issues/3)), command receipts, `expect_doc` and the
production plan for 0.9.0 ([#5](https://github.com/acidka/chandelier/issues/5)).

## Support

Chandelier is free and open source, built in spare time. If it saves you time in Illustrator, you can buy me a
coffee on Ko-fi:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

## Licence

Code: [MIT](LICENSE). The logo and hero images are not covered by the MIT licence: see [brand](docs/brand.md#licence).
Adobe and Illustrator are trademarks of Adobe Inc.; this project is not affiliated with or endorsed by Adobe.
