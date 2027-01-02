# Setup

[← README](../README.md)

How to install Chandelier in each client, what the first run asks for, and the settings worth knowing. Every environment
variable: [API reference](api/README.md#environment).

## What you need

- **macOS, or Windows 11**, with **Adobe Illustrator 2025 or later** running. Tested on 29.1 on macOS and 2027 / 31.0 on
  Windows 11 ARM64; 31.0 on macOS confirmed by a production user ([#5](https://github.com/acidka/chandelier/issues/5)).
  What is supported and for how long: [support policy](contract.md#support-policy-d2).
- **Node.js 22.15 or later** for the Claude Code plugin and every `npx` route. The Claude Desktop bundle doesn't need it.

## Install

### Claude Code: plugin (recommended)

The MCP server, the Illustrator skill and the `/ai-preview` and `/ai-preflight` commands:

```
/plugin install chandelier --marketplace acidka/chandelier
```

On Claude Code older than 2.1.275: `/plugin marketplace add acidka/chandelier`, then `/plugin install chandelier@chandelier`.

The server alone, without the plugin:

```sh
claude mcp add chandelier -- npx -y chandelier-mcp            # macOS
claude mcp add chandelier -- cmd /c npx -y chandelier-mcp     # Windows
```

### Claude Desktop

Download `chandelier-<version>.mcpb` from the [releases](https://github.com/acidka/chandelier/releases) and open it (or
**Settings → Extensions → Install extension**). It brings its own dependencies and runs on Claude Desktop's built-in Node.

### Cursor and VS Code

[![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

The buttons add the server (`npx -y chandelier-mcp`). For the Illustrator skill, the commands and the icon in Cursor, add
the Chandelier plugin: copy the repository's `plugin/` folder to `~/.cursor/plugins/local/chandelier` (a copy, not a
link), then **Developer: Reload Window**. On Windows, if the server doesn't start, use the `cmd /c` config below.

### Codex

```sh
codex mcp add chandelier -- npx -y chandelier-mcp
npx chandelier-mcp install-skill        # optional: Codex then picks the Illustrator skill up by itself
```

### Any other MCP client

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

On Windows use `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: Windows has only `npx.cmd`, no `npx`
executable. The plugin and the Claude Desktop bundle handle this themselves.

Chandelier is also in the official [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.acidka/chandelier)
as `io.github.acidka/chandelier`, for clients that install servers from it.

### The Illustrator skill in other agents

The server alone brings the skill too: the agent reads it with `status {guide: "main"}` (the server instructions say so)
or as the resources `chandelier://skill/<name>`. For an agent to pick it up by itself, copy it into its skills folder with
`npx chandelier-mcp install-skill` (Codex found automatically; `--dir <skills folder>` for others). Run it again after an
upgrade: the server says when a copy is out of date.

## Check that it works

With Illustrator running:

```sh
npx -y chandelier-mcp try        # a small test card in a new document, left open; --launch starts Illustrator first
```

Then ask your agent for something: [what you can ask](features.md#what-you-can-ask).

## First run

- **macOS:** on the first call macOS asks whether your terminal (or app) may control Illustrator. Allow it, or later in
  **System Settings → Privacy & Security → Automation**.
- **Windows:** nothing to allow. Run Illustrator and your MCP client at the same level (both normal, or both "Run as
  administrator"). The first start compiles a small helper (a few seconds); later starts reuse it. Illustrator can't
  save or open files whose path is 260 characters or longer; the server refuses those with a message.
- **Node version:** the plugin and `npx` start the server with the first `node` on your PATH. If that is older than
  22.15 (an old nvm default, for example), the server says so through its `status` tool instead of starting. Install a
  current Node and make it the default (`nvm install 22 && nvm alias default 22`, or `brew install node`), or give the
  full path of a newer `node` as the command, then restart your MCP client.

## Settings

- **Smaller tool list:** clients that load every tool schema up front can set `CHANDELIER_TOOLS=lean`: the eight tools
  a build uses plus a `tools` tool that lists, explains and calls the rest — about 5.0 k tokens per request instead of
  18.3 k ([benchmarks](research/benchmarks.md#tool-list-size)). A design-from-image run with it scored 10 of 10
  with no extra tool calls ([run](research/benchmarks.md#m2-with-the-lean-tool-profile--2026-11-24-arm-c2-1-run-040)).
  A comma-separated list of tool names works too.
- **Short replies:** every tool result is re-read on each later request, so replies are brief by default. A create
  step lists its first 20 items (2 178 → 271 tokens for 100), `get_items` and `document_info` return a short head, and
  `fields` asks for more ([benchmarks](research/benchmarks.md#reply-size)). `configure {reply: "full"}` or
  `CHANDELIER_REPLY=full` brings back every key.
- **Several documents at once:** agents of one session can each work in their own document: every call takes `doc` (a
  name or path). Two print pages took 86 s together, 196 s one after the other
  ([benchmark](research/benchmarks.md#2n-two-documents-at-once-doc-against-one-after-the-other--2026-12-31)). Illustrator runs the calls in turn ([details](api/README.md#conventions)).
- **Several Illustrator versions installed:** `CHANDELIER_APP` sends every call to one install — macOS: the app,
  `CHANDELIER_APP="/Applications/Adobe Illustrator 2025/Adobe Illustrator.app"`; Windows: its `Illustrator.exe`.
- **Update notice:** once a day the server asks npm whether a newer `chandelier-mcp` is out (nothing about you is sent);
  `status` and `doctor` say so when it is. `CHANDELIER_UPDATE_CHECK=0` turns it off.

## When something goes wrong

- **Something not working?** `npx -y chandelier-mcp doctor` checks Node, Illustrator (running, version; never
  launched), the panel (installed, version, `PlayerDebugMode`, open, protocol) and your `CHANDELIER_*` settings, and
  prints a report to paste into a [bug report](https://github.com/acidka/chandelier/issues/new?template=bug.yml).
- **Call log:** `CHANDELIER_LOG_FILE=/path/to/file` appends one JSON line per tool call (time, tool, action, call id, ms,
  ok, error code and `ran`, transport, reply size; never arguments or document text), made to attach to a bug report.
  `CHANDELIER_LOG=debug` writes the same to stderr with the error's first lines, for development.

Known Illustrator failures and how Chandelier handles them: [quirks](research/illustrator-quirks.md). Known bugs: [bugs](bugs.md).

## The panel

Chat with the agent inside Illustrator: [Chandelier panel](panel.md#set-up).

## From source

```sh
git clone https://github.com/acidka/chandelier.git && cd chandelier
npm install && npm run build      # then point your client at node /absolute/path/to/chandelier/dist/index.js
```

Building, testing and contributing: [CONTRIBUTING](../CONTRIBUTING.md).
