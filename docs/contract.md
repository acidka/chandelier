# Support policy and the 1.0 contract

What you can rely on when you build on Chandelier: which systems it runs on and for how long (D2), and which parts
of the API stay the same between releases (D3). Both apply from 1.0. Until then, the 0.x releases follow them as well,
except that a 0.x minor release may break something. The breaking change is then marked "⚠ Breaking" in its row of
the [CHANGELOG](../CHANGELOG.md) releases table (D4).

## Support policy (D2)

| What | Supported | Tested |
|---|---|---|
| Adobe Illustrator | 2025 (29.x) and later: the current major version and the two before it | 29.1 on macOS in every release (the live workflow on the self-hosted Mac); 2027 / 31.0 on Windows 11 ARM64 by hand; 31.0 on macOS by a production user ([#5](https://github.com/acidka/chandelier/issues/5)) |
| macOS | the macOS versions the supported Illustrator versions run on | macOS 27.2 (Apple silicon) |
| Windows | Windows 10 and 11 on x64, Windows 11 on ARM64 (the CEP panel cannot run on ARM64: Illustrator there has no CEP) | Windows 11 ARM64 in a VM (unit tests and the W1 live tests) |
| Node.js | 22.15 or later, on Node's Active and Maintenance LTS lines (22, 24, …) | 22 in CI and on the release runner |
| MCP | the protocol versions of the `@modelcontextprotocol/sdk` release Chandelier ships with | Claude Code, Claude Desktop, Codex, Cursor |

How long:

- **A new Illustrator major version** is supported once the live suite passes on it. That is a patch release when no
  code has to change.
- **An Illustrator major version is dropped** when it is no longer one of the newest three. A minor release drops it,
  and the release before announces it. The server goes on talking to an older Illustrator. `status` then names the
  version, and `status {capabilities}` shows what it lacks.
- **A Node.js major version is dropped** in the first minor release after it reaches end of life upstream. The server
  refuses to start on an unsupported Node and says which version it needs (`chandelier-mcp doctor` shows the same).
- **Security fixes** go into the latest release only, and are not backported before 1.0. Report them as [SECURITY.md](../SECURITY.md) says.

Not yet covered by a test: two Illustrator versions in the same live run (R3). `test/live-versions.mjs` runs the live
suite on every version that is open, but only 29.1 is installed on the release Mac, so other versions rest on users' reports.

## The contract (D3)

From 1.0, versions follow [semver](https://semver.org): a **patch** fixes something, a **minor** adds something, and
a **major** release breaks something, with a migration note in its CHANGELOG row.

### What stays the same within a major version

- **Tools and parameters**: every tool name, every parameter name, and its type. A parameter's allowed values may
  grow (a new enum value, a wider range), but not shrink. A new parameter is always optional. The snapshot is
  [docs/api/contract.json](api/contract.json), and unit test `contract` fails on any build that removes, renames or
  retypes something in it.
- **Reply fields** documented in the [API reference](api/README.md): their names, types and meaning. New fields may
  appear, so read replies by name and ignore what you don't know.
- **The error envelope** `{error, code, ran, next?}`. The `code` values in the [error table](api/README.md#errors) are
  never removed or reused for something else, and new ones may appear. Branch on `code` and `ran`, never on the
  `error` text.
- **Receipts and keys**: a `call` id in every `run_script` / `batch` reply, `status {call}` with one shape (below),
  and a `key` that runs a call once.
- **The panel protocol** (`protocol` in `~/.chandelier/panel.json`): a server and a panel of the same major version
  work together in both directions. Unit test `compat` runs this build against the last release's panel and server.
- **The command line**: `chandelier-mcp run` exit codes (0, 1, 2, 3, 4, 64), the `try`, `doctor` and `install-skill`
  commands, and the `CHANDELIER_*` environment variables in the [API reference](api/README.md#environment).
- **Coordinates and units**: the artboard's top-left corner is the origin, y grows down, and lengths are in the
  session units (D5).

### What may change in any release

- The wording of descriptions, guides, prompts, skills, `next` hints and error messages, and the order of fields in a
  reply.
- What a check finds. Preflight may report new kinds of issues, and `differences`, `low_contrast` and the scene
  analysis may score differently.
- Timings, reply sizes, the brief reply's choice of fields (within the documented ones), and preview pixels.
- The runtime inside Illustrator (`$.global.AIA` and its modules) beyond what the API reference documents. A builder
  for `run_script` should use the documented helpers only.

<a id="status-call-one-shape"></a>
### `status {call}`: one shape

Both kinds of call answer in one shape, as promised on [#5](https://github.com/acidka/chandelier/issues/5):

```json
{"call": "fa537d-12", "status": "ok", "ms": 41, "doc": "Card.ai", "key": "job-7", "tool": "batch",
 "started": "…", "finished": "…", "reply": {…}, "illustrator": {"call": "fa537d-12", "cmd": "script", "finished": true, "ok": true, "ms": 41, "doc": "Card.ai", "created": […]}}
```

`call` and `status` (`ok`, `failed`, `running` or `unknown`) are always there. `ms`, `doc`, `error` and `created` are
at the top whenever they are known. A keyed call adds `key`, `tool`, `started`, `finished` and `reply`, and
`illustrator` comes when Illustrator still has a record of the call. In 0.x a keyed call's reply also carries `id`, the
old name for `call`. `id` goes away in 1.0.

### Changing the contract

- **Adding** a tool, a parameter, an enum value or an error code: run `node scripts/contract.mjs --write` and commit
  `docs/api/contract.json` with the change. The test asks for this, because the snapshot must list everything.
- **Breaking** something: before 1.0, a minor release with "⚠ Breaking: …" at the end of its CHANGELOG row. After
  1.0, a major release with a migration note. In both cases, rewrite the snapshot in the same commit.
  `node scripts/contract.mjs` lists what a build breaks.
- **Deprecating**: the old name keeps working for the rest of the major version, the API reference says what replaces
  it, and the next major version removes it.
