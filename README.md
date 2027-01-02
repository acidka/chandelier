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
  <a href="#chandelier-panel"><b>Chandelier panel</b></a> ·
  <a href="#how-it-works"><b>How it works</b></a> ·
  <a href="#status"><b>Status</b></a>
</p>

**Chandelier** is an [MCP](https://modelcontextprotocol.io) server that gives AI agents (Claude Code, Claude Desktop, Cursor, Codex…)
hands and eyes in **Adobe Illustrator**. They build print-ready documents, edit them, look at the result, fix it and
export. One persistent connection makes a call cost **~5 ms instead of ~330 ms**, and a whole page is **one call**.

<p align="center">
  <img alt="Demo: Claude builds a 12-page 2027 wall calendar in Illustrator through Chandelier, checks it, fixes the title colours and exports a PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* is *люстра* in Ukrainian, and «люстра» is what Ukrainian designers call Illustrator.

## Features

<table>
  <tr>
    <td width="50%"><b>⚡ Fast</b><br>~5 ms per call, up to 1,000 steps in one <code>batch</code></td>
    <td width="50%"><b>👀 Looks at its work</b><br>Renders the page, compares it with your reference and lists every difference</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Print-ready</b><br>CMYK, real bleed, spot colours, trapping, PDF/X-4 and a thorough <code>preflight</code></td>
    <td width="50%"><b>📐 34 print products</b><br>Cards, booklets, folds, banners, die-cut stickers: set up right in one call</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 Images to vectors</b><br><code>scene</code> turns a picture into clean, editable shapes with global swatches</td>
    <td width="50%"><b>🏭 Production runs</b><br>A file per CSV row, the same edit across a folder, every colour on brand</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Full scripting</b><br>ExtendScript with a helper library and ready recipes when tools aren’t enough</td>
    <td width="50%"><b>🛟 Safe by design</b><br>Never touches a document it wasn’t asked to change; cleans up after failed calls</td>
  </tr>
</table>

**[All features →](docs/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Same jobs, fresh Claude agents, 2026-11-22. <a href="docs/features.md#why">The numbers</a> · <a href="docs/research/benchmarks.md">every run and the caveats</a></sub></p>

## Quick start

**Needs:** macOS or Windows 11, Adobe Illustrator 2025 or later, running; Node.js 22.15 or later for everything but Claude Desktop.

**Claude Code — plugin (recommended):** the MCP server, an Illustrator skill and the `/ai-preview` and `/ai-preflight`
commands.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** download `chandelier-<version>.mcpb` from the [releases](https://github.com/acidka/chandelier/releases)
and open it (or **Settings → Extensions → Install extension**). It brings its own dependencies and runs on Claude
Desktop's built-in Node.

**Cursor and VS Code — one click:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**Any MCP client — server only:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

On Windows use `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: Windows has only `npx.cmd`, no `npx`
executable. The plugin and the Claude Desktop bundle handle this themselves.

**Check that it works** (Illustrator running): `npx -y chandelier-mcp try` makes a small test card in a new document
in a few seconds and leaves it open (`--launch` starts Illustrator first).

**[Setup guide](docs/setup.md)**: permissions, Windows, Codex and other agents, the Illustrator skill, a smaller tool list, logs, troubleshooting, building from source.

## What you can ask

> Recreate the poster in `poster.png` as an editable CMYK A3 document with a 3 mm bleed, using global swatches and
> paragraph styles, and export a PDF/X-4.

> Make a 2027 wall calendar: 12 A4 landscape pages, Monday first, ISO week numbers, weekends in red.

> Preflight the open document, fix every error, and tell me what you changed.

> Make a certificate for every row of `attendees.csv` and export one PDF per person, named after them.

## Chandelier panel

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="The Chandelier panel in Illustrator, three tabs: the chat with the agent, earlier sessions, and the connection status" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Chat with the agent without leaving Illustrator. Select something, write “make this red”, and it changes exactly that. Attach screenshots, keep a conversation per document, work with Claude Code, Codex or your own agent, in nine languages. macOS, and Windows with x64 Illustrator.

**[Install it and see what it can do →](docs/panel.md)**

## Tools

**36 tools** (37 with the panel), from `create_text` to `preflight`; every tool that changes a document can also be a step in `batch`.

[The list by group](docs/features.md#tools) · [API reference with examples](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Each tool call becomes one Apple event (macOS) or COM call (Windows) that runs one command in a runtime loaded once into
Illustrator. In panel mode the same commands go through the panel (~1.6 ms per call), which also tells the server what you
select and write. Architecture and decisions, with their pros and cons: [plan](docs/plan.md).

## Status

**0.13.0** (2027-01-01) for macOS and Windows: npm, MCP Registry, Claude Code and Cursor plugins, Claude Desktop bundle.

[What’s new](CHANGELOG.md) · [Roadmap](docs/roadmap.md) · [All docs](docs/README.md) · [Contributing](CONTRIBUTING.md)

## Support

Chandelier is free and open source, built in spare time. If it saves you time in Illustrator, you can buy me a
coffee on Ko-fi:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Thanks to [ChiayenGu](https://github.com/ChiayenGu) for the panel redesign, sessions, image attachments and the Codex bridge ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)), and to [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) for field reports from a production pipeline ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

## Licence

Code: [MIT](LICENSE). The logo and hero images are not covered by the MIT licence: see [brand](docs/brand.md#licence).
Adobe and Illustrator are trademarks of Adobe Inc.; this project is not affiliated with or endorsed by Adobe.
