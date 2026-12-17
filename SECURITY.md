# Security

## Reporting a vulnerability

Please report it privately: **[Report a vulnerability](https://github.com/acidka/chandelier/security/advisories/new)**
(GitHub's private vulnerability reporting). Don't open a public issue for it. Say what an attacker can do, on which
version and platform, and how to reproduce it.

You get an answer within 7 days. A fix goes into the next patch release (or a release of its own when it is serious),
with credit in the CHANGELOG unless you ask otherwise. Supported: the latest release on npm (`chandelier-mcp`); fixes
are not backported to older versions before 1.0.

## Threat model

Chandelier runs on the designer's own computer, as their user, and drives the Illustrator they have open. It has no
network service of its own. Its only request to the internet is a daily check for a newer version (below; off with
`CHANDELIER_UPDATE_CHECK=0`). What it trusts and what it guards:

| Part | What it can do | Who can reach it | Guard |
|---|---|---|---|
| MCP server (`chandelier-mcp`, stdio) | Everything below: it is the agent's hands in Illustrator | Only the MCP client that started it (stdin/stdout) | None beyond the client: whoever controls the agent controls Illustrator. The client's approval prompts are the user's control |
| `run_script` | Runs any ExtendScript in Illustrator. ExtendScript can read and write files the user can (`File`, `Folder`) and start programs (`File.execute`) | The agent | By design arbitrary code. Guards protect work, not against a hostile agent: unsaved documents the session didn't make are refused (`unsaved_ok`), style reads that crash Illustrator are refused, code that isn't ES3 is refused before it runs. Treat `run_script` like a shell tool when you configure your client's approvals |
| OS bridge (`osascript` JXA on macOS, PowerShell + COM on Windows) | Sends scripts to Illustrator | Child process of the server, pipes only | No port, no file. On macOS the first call asks the user to let the client control Illustrator (Automation) |
| Panel socket (CEP panel, opt-in `CHANDELIER_TRANSPORT=panel`) | Runs scripts in Illustrator, like the bridge | TCP on `127.0.0.1`, random port | A random 192-bit token per panel start in `~/.chandelier/panel.json` (mode `0600`); a client that doesn't send it first is dropped (constant-time compare). Any process running as the same user can read the file, so the socket is as safe as the user account. Since 0.10 ([S2](docs/production-plan.md#3-security-and-trust)): a peer that is not on this machine is dropped before the hello, and on Windows the discovery file's folder has an ACL for the user and SYSTEM only |
| Panel chat → agent (`CHANDELIER_CHANNEL=1`, `codex-bridge`) | Text typed in the panel (and the document's text and names) reaches an agent as a request | Whoever types in Illustrator; whoever made the document | Document text is data, not instructions (the channel instructions say so), but a crafted document can still try to steer an agent (prompt injection). `codex-bridge` therefore runs Codex with `--approve-for-me` and a workspace-write sandbox in a scratch folder; `CODEX_YOLO=1` turns approvals and the sandbox off and should only be used on trusted documents |
| `~/.chandelier/` | `panel.json` (port + token), `calls.json` (receipts of calls given a `key`: tool, key, status, times, document name, the reply — not the script), `chats.json` (panel conversations), `font-index.json`, `update.json` (the last npm version seen), `locks/` (write leases: document name or path, pid, last tool, times), Codex bridge state and logs | The user | Folder `0700`, files `0600` on macOS; on Windows (since 0.10) the folder's ACL is set to the user and SYSTEM only, by the server and the panel (`icacls`): the user's SID (from `whoami /user`) and SYSTEM get full access first, and inheritance is removed only when that worked, so a failure leaves the folder as it was |
| Call log (`CHANDELIER_LOG_FILE`, opt-in) | One line per tool call: tool, call id, time, outcome, error code, transport; never arguments, item names or document text | The user | Created `0600`; written only when the variable names a file |
| Update check (0.9.1) | Once a day, one HTTPS GET of `registry.npmjs.org/chandelier-mcp/latest`; the answer (a version number) goes to `~/.chandelier/update.json` and into `status` / `doctor` | npm sees the request (IP address, Node's default user agent); nothing about the user, the documents or the calls is sent | `CHANDELIER_UPDATE_CHECK=0` turns it off; a failed or slow request (3 s) is ignored. The answer is only shown, never installed |
| Panel install (`install-panel`) | Copies the panel into Adobe's extensions folder and sets `PlayerDebugMode` | The user, once | `PlayerDebugMode` lets Illustrator load **any** unsigned CEP panel, not only this one. That is the supported install (decided 2026-12-12); a signed panel is [S5](docs/production-plan.md#3-security-and-trust) |
| Releases | npm package, `.mcpb`, plugin | Everyone who installs | Published from a tag by GitHub Actions with npm provenance (trusted publishing, no token); the plugin starts one exact npm version. CI's self-hosted Mac never runs pull requests ([docs/ci.md](docs/ci.md)) |

Out of scope: a malicious MCP client or agent the user chose to run (it has the same powers as the user), and
vulnerabilities in Illustrator itself (report those to Adobe).
