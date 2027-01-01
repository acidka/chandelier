# API reference

The contract of the Chandelier MCP server: how a client talks to it, what every tool takes and what it returns, with
requests and responses captured from Illustrator. It is for anyone who writes a client, a bridge or an agent
integration and wants to know how the server behaves without reading the code. To make a design with an agent, read
the [agent guide](../agent-guide.md); to answer the panel's chat from your own agent, read
[Writing your own panel bridge](../panel-bridge.md).

The tool pages are generated from the code (`scripts/api-docs.mjs`), so they match the schemas the server sends.
The meaning of each parameter is in [params.json](params.json). The examples are in [examples.json](examples.json),
captured by `scripts/api-examples.mjs` from a scratch document. A unit test fails when a tool or parameter changes and
these files don't.

## Talking to the server

Chandelier is an [MCP](https://modelcontextprotocol.io) server over **stdio**: newline-delimited JSON-RPC 2.0 on the
process's stdin and stdout (stderr is for logs). Start it with `npx -y chandelier-mcp` (or `node dist/index.js` from a
checkout). Any MCP client works: the official SDKs, or plain JSON lines.

```jsonc
// → client                                                    ← server
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},
  "clientInfo":{"name":"my-client","version":"1.0"}}}
                                                               {"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-18",
                                                                 "capabilities":{"tools":{…},"prompts":{…},"resources":{…}},
                                                                 "serverInfo":{"name":"chandelier","version":"0.13.0"},
                                                                 "instructions":"chandelier drives Adobe Illustrator…"}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
                                                               {"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"status",
                                                                 "description":"…","inputSchema":{…}}, …]}}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"create_shape",
  "arguments":{"shape":"rect","x":20,"y":20,"w":160,"h":100,"fill":"#1e2a44"}}}
                                                               {"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text",
                                                                 "text":"{\"count\":1,\"items\":[{\"uuid\":\"1123\",\"box\":[20,20,160,100]}]}"}]}}
```

The `instructions` string in the `initialize` result holds the conventions below in short form. Agents read it once
per session instead of in every tool description. The server also offers MCP **prompts** (0.10: `recreate_design`, `print_export`,
`preflight_fix`, `print_product`, `calendar`, `labels_sheet`, `barcode`, `style_guide`, `data_merge`, `trapping`; one
for every recipe, unit test `server`)
and **resources** `chandelier://skill/<name>`, the Illustrator skill that `status {guide}` returns.

### Environment

| Variable | Effect |
|----------|--------|
| `CHANDELIER_TRANSPORT=panel` | Run scripts through the Chandelier panel (faster; falls back to the OS bridge while the panel is closed) and add the `events` tool |
| `CHANDELIER_CHANNEL=1` | With the panel: push the designer's messages as `notifications/claude/channel` instead of `events` ([panel bridge](../panel-bridge.md#waking-an-idle-agent-instead-of-polling)) |
| `CHANDELIER_TOOLS=lean` (or a comma list) | A smaller tool list (`status`, `documents`, `batch`, `run_script`, `preview`, `export`, `find_items`, `get_items`) plus a `tools` tool that lists, searches, describes and calls the rest |
| `CHANDELIER_REPLY=full` | Every reply in full (default `brief`; also `configure {reply}`) |
| `CHANDELIER_LOG_FILE=<path>`, `CHANDELIER_LOG=debug` | One JSON line per tool call: `t`, `v`, `pid`, `tool`, `action`, `call`, `ms`, `ok`, `code`, `ran`, `transport`, `chars`, `images`, `reply` (file `0600`; never arguments or document text). `debug`: to stderr, plus `error` (its first 300 characters) |
| `CHANDELIER_RETRY_LIMIT` | Refuse a call that failed this many times in a row with the same arguments (default 3; `0` = off) |
| `CHANDELIER_LOCK`, `CHANDELIER_LOCK_LEASE`, `CHANDELIER_LOCK_WAIT` | The write lock per document across Chandelier servers (0.10): `0` = off; lease after a write (default 30 s) and how long another server's write waits (default 10 s) |
| `CHANDELIER_UPDATE_CHECK=0` | No daily check for a newer version (below) |
| `CHANDELIER_BRIDGE_START_MS` | How long to wait for the OS bridge to start (default 15 000; slow or emulated machines) |

**Tool annotations** (0.9.1). Every tool carries MCP `annotations`, so a client can auto-approve the read-only ones:
`readOnlyHint: true` on `document_info`, `find_items`, `get_items`, `get_tree`, `fonts`, `preview`, `preflight` (and
`tools` in the lean profile); `destructiveHint: false` on the tools that only add (`create_*`, `duplicate_items`, `place`,
`selection`, `configure`, `status`, `events`); `idempotentHint: true` on `selection`, `configure`, `modify_items`,
`align_items`; `openWorldHint: false` on all (local Illustrator and files only). Hints equal to the MCP defaults are
left out to keep the tool list small. They are hints, not a security boundary: `run_script` can do anything.

**Update notice** (0.9.1). Once a day the server asks npm for the latest `chandelier-mcp` (one GET of
`registry.npmjs.org/chandelier-mcp/latest`; nothing about you or your documents is sent) and keeps the answer in
`~/.chandelier/update.json`. When it is newer, `status` adds `update: {latest, current, how}` and `doctor` prints a
warning line. Offline, it says nothing. `CHANDELIER_UPDATE_CHECK=0` turns it off.

**Headless runs (0.10).** `npx chandelier-mcp run job.json [--dry-run] [--key <key>] [--launch] [--quiet]` runs a
job without an MCP client: the file holds batch arguments (`{steps, expect_doc?, key?, files?, out_dir?, export?}`), a
bare array of steps, or one tool call `{tool, args}`. It goes through the same server code (codes, `ran`, receipts,
the write lock), prints the reply as JSON and exits with **0** ok, **1** failed and nothing ran, **2** failed part-way,
**3** outcome unknown (`status {call}` before running it again), **4** `--dry-run` found problems, **64** usage.
Illustrator is not started unless `--launch` is given.

**Preview view (MCP Apps, 0.10).** For clients that announce the MCP Apps extension (`io.modelcontextprotocol/ui`
with `text/html;profile=mcp-app` in `initialize`), `preview` carries `_meta.ui.resourceUri: "ui://chandelier/preview"`
and the server serves that view: the preview images with **Refresh** (`preview` again), **Preflight** (error and
warning counts) and **Export PDF…** (asks the agent in the chat). Other clients get the tool list without the `_meta`.
`preview {show: "user"}` sends the images only to the view (`structuredContent.images: [{data, mimeType}]`, which
hosts keep out of the model's context) and the model gets one line instead: fewer tokens when the agent doesn't need
to look. Without MCP Apps support `show` changes nothing. The view is plain HTML with no network access.

## Replies

A tool call returns `content`, a list of items:

- **Text with JSON.** Almost every tool returns one text item whose text is a JSON value: the result (pages show it
  pretty-printed). Parse `content[0].text`.
- **Warnings.** A second text item `warnings: [ … ]` when Illustrator or Chandelier noticed something that didn't stop
  the call (a font substituted, a locked item skipped).
- **Units / frame note.** Tools that take or return positions end with a text item `units: pt`, or `frame: …` when
  the coordinates are not from the active artboard (a pinned `configure {artboard}`, `origin: "document"`, a batch
  step's `artboard`).
- **Images.** `preview`, `scene` and `events {image}` return `{"type": "image", "mimeType": "image/png", "data":
  "<base64>"}` items, usually after a text item with the measurements.
- **Brief by default.** Replies keep the keys an agent usually needs (for example `uuid` and `box` of created items).
  `fields` on the reading tools asks for other keys; `configure {reply: "full"}` returns every key.
- **Size cap.** A text reply over 20 000 characters stays valid JSON: its largest list keeps its first items and a
  long string is cut, and the reply gets `truncated: {cuts: [{path: "items", shown: 35, total: 110} | {path, chars}],
  hint}` (a top-level list or string is wrapped as `{result, truncated}`). Before 0.8.12 the text was cut mid-JSON.
  Lists also stop at their `limit` with a `more` count.

### Errors

A failed call is a normal result with `isError: true`. Its text is JSON (since 0.9.0 always, with a `code`):

```json
{"error": "No item with uuid 999999 in API examples. It may have been deleted, or belong to another document.", "code": "E_REF_NOT_FOUND", "ran": "yes", "doc": "API examples"}
```

| Key | When |
|-----|------|
| `error` | always: what went wrong and, where possible, what to do |
| `code` | always (0.9.0): a stable error code, below. Branch on it, not on the wording |
| `ran` | always (0.9.0): did Illustrator run anything? `"no"`: nothing changed, fix and repeat · `"maybe"`: the call may still have run (`E_TIMEOUT`, `E_CRASHED`, `E_BUSY`, `E_BRIDGE`, `E_PANEL`): check `status {call}` before repeating a write · `"yes"`: the runtime started and failed, partial changes possible (`history undo`) |
| `next` | some codes (0.9.1): the call to make next, e.g. `E_REF_NOT_FOUND` → `"find_items or get_tree: see what exists"`, `E_TIMEOUT` → `"status {call: \"3b3c11-1\"} before repeating a write"` (the call id filled in). Advice for an agent; the wording may change, so don't branch on it |
| `line`, `where` | an ExtendScript error: the line in your `run_script` code (or in the runtime module) |
| `doc` | the document the call ran against |
| `warnings` | anything noticed before the failure |

**Error codes.** The wording of `error` may change in any release; a code is renamed or removed only in a release
marked breaking. A failed `batch` carries the code of the step that failed. Errors the MCP SDK makes itself (argument
validation) get one too.

| Code | Meaning |
|------|---------|
| `E_ARGS` | Arguments missing, unknown, out of range or not allowed together: fix the call |
| `E_NOT_FOUND` | A file, image, data file, preset, recipe or guide named in the call does not exist |
| `E_REF_NOT_FOUND` | Refs matched no item, or an artboard / layer / style / swatch named in the call does not exist |
| `E_NO_DOCUMENT` | No document is open (or the one asked for is not) |
| `E_FONT` | A font is not installed |
| `E_EXPECT_DOC` | batch {expect_doc}: the active document is not the expected one; nothing ran |
| `E_UNSAVED_GUARD` | Refused: the document has unsaved changes this session did not make (unsaved_ok after the user agrees), or a save/close/restart would lose them |
| `E_STYLE_READ` | Refused: the code reads a style's attributes, which crashes Illustrator |
| `E_ES3` | Refused: the code is not ES3, Illustrator's script language; nothing ran |
| `E_SCRIPT` | The run_script code threw an error in Illustrator (`line` says where), or a run_script batch step returned {ok: false} |
| `E_RETRY_LIMIT` | Refused: the same call failed several times in a row (CHANDELIER_RETRY_LIMIT) |
| `E_LOCKED` | Refused: another Chandelier server is writing to this document (its lease did not end within CHANDELIER_LOCK_WAIT); nothing ran |
| `E_KEY` | A keyed call is still running or its outcome is unknown: check status {call}, retry with a new key |
| `E_CALL_UNKNOWN` | status {call}: no such call id |
| `E_MRAP` | Illustrator's transient internal error (MRAP): retry once; if it repeats, save and status {restart} |
| `E_NOT_RUNNING` | Illustrator is not running: start it, or status {launch: true} |
| `E_CRASHED` | Illustrator quit or crashed during the call |
| `E_TIMEOUT` | No answer before the timeout: the call may still finish; check status {call} before repeating a write |
| `E_BUSY` | Illustrator stayed busy or refused the call (often a modal dialog is open) |
| `E_PERMISSION` | The OS blocked the call (macOS Automation permission; Windows elevation mismatch) |
| `E_PANEL` | The Chandelier panel is not connected, closed or disconnected (CHANDELIER_TRANSPORT=panel) |
| `E_BRIDGE` | Another failure between the server and Illustrator |
| `E_ILLUSTRATOR` | Illustrator could not do what was asked (any other error from inside Illustrator) |
| `E_INTERNAL` | Any other error in the server |

**`run_script` code is checked as ES3** before it is sent: a syntax error (`let`, arrow functions, template strings…)
comes back at once as `{"error": "not run: the code is not ES3 …", "line": 2, "column": 5}`; a comment `// es3:off`
skips the check. When Illustrator then fails on an ES5 call (`.map`, `JSON`, `Object.keys`), the error gets a `hint`.

**Repeated failures.** The same call (tool and arguments) failing 3 times in a row, or 5 times in 10 minutes, is
refused without running (`not run: this exact … call failed …`) until something changes: other arguments, a success,
or time. `CHANDELIER_RETRY_LIMIT=0` turns this off for clients that retry by their own rules.

Arguments are checked before Illustrator is touched. A wrong type or a value outside an enum or range comes back as an
`isError` result from the MCP SDK, naming the parameter and the allowed values (code `E_ARGS`):

```json
{"error": "MCP error -32602: Input validation error: Invalid arguments for tool create_shape: Invalid option: expected one of \"rect\"|\"rounded_rect\"|\"ellipse\"|\"polygon\"|\"star\"|\"line\" at shape", "code": "E_ARGS", "ran": "no"}
```

An **unknown key** is refused too, rather than ignored, so a guessed name doesn't silently do nothing:

```json
{"error": "unknown argument \"move\" (did you mean dx, dy?). transform_items takes: refs, dx, dy, scale, sx, sy, rotate, reflect, origin, as_group, copies, scale_strokes.", "code": "E_ARGS", "ran": "no"}
```

**Timeouts.** A call that runs past the `timeout` (`configure`, default 300 s) is reported as timed out. Illustrator
may still finish it: `status` shows `last_call` (finished? created uuids) so you can check before retrying.
`last_call` is `{call, cmd, started, finished, ok, ms, created, doc, error?}` for the last call that may have changed
something (read-only calls don't replace it). Don't retry a write blindly after a timeout or a lost reply: check first.

**Command receipts.** Every `run_script` and `batch` reply carries its `call` id (`"3fa9c1-17"`: unique across server
processes) and `saved` (`false` = the active document has unsaved changes after the call). `status {call: id}` says
whether that call finished and succeeded: `status` is `ok`, `failed`, `running` or `unknown`, from Illustrator's own
record of its last 30 calls (kept across server and panel restarts, lost when Illustrator restarts) and, for calls
with a `key`, from the log.
The reply has one shape (since 0.10): `{call, status, ms?, doc?, error?, created?, illustrator?}`, where `status` is
`ok`, `failed`, `running` or `unknown` and `illustrator` is Illustrator's own record `{call, cmd, finished, ok, ms, error?,
doc, created}` while it still has one. A keyed call adds its log entry: `key, tool, started, finished, reply?` (and `id`,
the old name for `call`, until 1.0). See [the contract](../contract.md#statuscall-one-shape).

Give `run_script` or `batch` a `key` (any string, e.g. a job id) to make the call run once. It is written to
`~/.chandelier/calls.json` (the last 50 keyed calls on this machine, every server) before it is sent and again when
its reply arrives, so it outlives the server and Illustrator. A repeat with the same key:

| The first call | The repeat |
|----------------|------------|
| succeeded | returns `{already_done: true, key, call, finished, reply}` without running (`reply: null` and a `note` when it finished in Illustrator but its reply never arrived) |
| failed | runs again |
| is still running | fails: wait, then `status {call}` |
| nobody knows (no reply, and Illustrator has no record of it, e.g. it restarted) | fails: check the document, then use a new key |

Calls without a key write no file. `status {call: "list"}` shows the last 20 logged calls.

**Failed batch steps.** A step fails when it throws. A `run_script` step also fails when it returns an object with
`ok: false`, so a guard script as step 1 stops the batch (`stop_on_error`, default true) either way:
`return {ok: false, error: "expected Poster.ai"}` gives `failed_step: 0` with that error and the object in `data`
(code `E_SCRIPT`).
For the common guard, `batch {expect_doc: {name?, path?, saved?}}` checks the active document before step 0: if it
differs, no step runs and the call fails naming what it found. `timings: true` adds each step's `ms`.

**Several clients.** Each server runs its own calls one at a time, and the panel runs scripts one at a time for every
server connected to it. Since 0.10 two Chandelier servers on one machine don't interleave writes in one document
(F1, advisory): after a call that writes, a server holds a lease on its working document (`~/.chandelier/locks/`,
30 s after its last write; with `doc`, on the named one); another server's write to that document waits up to 10 s, then is refused with
`E_LOCKED` (`ran: "no"`, `holder: {pid, tool, since}`). Reads never wait; a lease of a process that is gone is free;
a call refused before it ran takes none. `CHANDELIER_LOCK=0` turns it off, `CHANDELIER_LOCK_LEASE` and
`CHANDELIER_LOCK_WAIT` (seconds) tune it. Other programs are not covered: let one client write to a document;
other MCP servers that only read Illustrator can run alongside. A tested pairing (issue #5, Illustrator
31): Chandelier as the only writer and Adobe's own Illustrator MCP as a read-only plane. The panel's socket doesn't
compete with Adobe's MCP for its session; a second stdio MCP client connected to Adobe's MCP does (its session is
taken over and it backs off), so connect one client to Adobe's MCP. Scripts and batches report a warning when the
active document changed during the call (a save under another name, a switch). `status` tells which way calls go: `transport` is `panel`
while the panel is connected, else `bridge` (the OS bridge), and in panel mode `panel {connected, version, protocol}`.

## Conventions

- **Coordinates.** `[x, y, w, h]` from the **top-left of the reference artboard**, **y grows down**, in the session
  **units** (`pt` by default; `configure {units: "mm" | "in" | "px"}`; `documents new {units}` sets them too). The
  reference artboard is the active one unless `configure {artboard}` pins it; a `batch` step's `artboard` moves the origin
  for that step. Type sizes and stroke widths are always pt. `configure {origin: "document"}` switches to Illustrator's
  own coordinates (y up).
- **Refs** pick items, alone or in a list: a **uuid** (string or number, from any reply; uuids change when a document is
  reopened), `"selection"`, `"name:Glob*"` (`*` and `?`), `"file:Glob*"` (linked
  images by file name, broken links too), `"layer:Name"` (the layer's items), `"artboard:N"` (items on
  that artboard), `"@n"` (the items of step n in the same `batch`).
- **Colours** are strings: `"cmyk(100,85,30,25)"`, `"#1e2a44"`, `"rgb(30,42,68)"`, `"gray(60)"` (K 60 % in CMYK
  documents), `"swatch:Name"`, `"swatch:Name@50"` (a 50 % tint), `"gradient:Name@45"` (at 45°), `"none"`. Replies use
  the same forms.
- **Many at once.** The create tools and `modify_items` take `items: [{…}, …]`; top-level props are shared defaults.
  `batch` runs many tool calls in one round trip; `@n` refs link its steps.
- **Undo.** Each tool call is one undo step in Illustrator (a whole `batch` too); `history {undo}` goes back by calls.
  One exception: a `fade` (`effects`) is two steps; `effects {clear: true}` takes it off in one call.
- **Which document.** Tools work on the active document. The server remembers the documents it created and returns to
  the one it was working on if the user switched in between. `run_script` refuses to run on a document with unsaved
  changes that this session didn't make (a crash would lose them) unless `unsaved_ok: true`.
- **Several documents at once.** `doc: "<name or path>"` on a call (every tool but `status`, `configure` and `fonts`) runs it
  in that open document and leaves the session's working document as it was, so agents that share one server (subagents
  of one session) can each build their own document. Give it on **every** call; `documents` takes it for `save`, `save_as`,
  `close` and `package`; a `batch` takes it for the whole batch, not per step or with `files`. A document that isn't open
  is refused (`E_NO_DOCUMENT`, `ran: "no"`); two open documents of one name need the path (`E_ARGS`). Illustrator still
  runs one call at a time: calls take turns, a long export holds the others up, and the document in front keeps changing.
  `configure` settings (units, pinned artboard) are shared by the whole session, and `documents new {units}` sets them too:
  use the same units everywhere. For real parallelism, run a server per installed Illustrator (`CHANDELIER_APP`; not tested
  with two versions yet).
- **No launch.** Tools never start Illustrator, except `status {launch: true}`.

## Tools

Each page has the description the agent reads, a parameter table (type, required, meaning), examples (request and
response) and the full JSON Schema of the arguments.

<!-- tools:start (generated by scripts/api-docs.mjs) -->

| Tool | What it does |
|------|--------------|
| [`status`](status.md) | Illustrator and server state: running, version, documents (created_here), settings, last_call (finished? created uuids: check after a timeout), latency, transpo |
| [`configure`](configure.md) | Session settings used by every tool (and by AIA.* helpers in run_script). units: "pt" (default) \| "mm" \| "in" \| "px" for positions and sizes (type sizes and str |
| [`documents`](documents.md) | Manage documents. Sizes are in session units (configure) unless "units" is given. |
| [`document_info`](document_info.md) | Compact summary of a document (default: active): colour space, bleed (session units, source xmp\|file\|unknown), artboards (rect [x,y,w,h] in session coordinates) |
| [`find_items`](find_items.md) | Find items in the active document (all depths) in one pass. All filters are optional and combine (AND): |
| [`get_items`](get_items.md) | Full detail of items by refs: box (visible) and geo (geometric) [x,y,w,h], layer, parent, opacity, blend, hidden/locked; paths: closed, points count, area, fill |
| [`get_tree`](get_tree.md) | Outline of the active document: layers → sublayers → groups → items, as {tree:[{layer, count, sublayers?, children:[{type, uuid, name, text?, count?, children?} |
| [`selection`](selection.md) | Read or change the selection in the active document. action: "get" (default) \| "set" (refs) \| "add" (refs) \| "remove" (refs) \| "clear" \| "all" (top-level items; |
| [`create_shape`](create_shape.md) | Create shapes. shape: rect / rounded_rect (r) / ellipse / polygon (sides) / star (points, inner) take a box x, y, w, h (top-left; polygon and star are inscribed |
| [`create_path`](create_path.md) | Create a path from points, several point lists (compound path), SVG path data "d" (y down, session units; scale and x, y place it) or measured points (fit). |
| [`create_text`](create_text.md) | Create text frames. One text = one object: set all lines of a paragraph, address or slogan in one text ("\n" + leading, or area text that wraps), never one obje |
| [`edit_text`](edit_text.md) | Change text frames (refs: text frames or groups containing them). In order: join → |
| [`modify_items`](modify_items.md) | Change many items in one call. refs + props apply the same props to all; items:[{ref, …props}] gives per-item values (top-level props are shared defaults). |
| [`delete_items`](delete_items.md) | Delete items by refs (a group and its children listed together are deleted once). Locked items are skipped unless force:true (items on locked layers are always  |
| [`transform_items`](transform_items.md) | Move / scale / rotate / reflect items (in that order: scale, reflect, rotate, move). |
| [`duplicate_items`](duplicate_items.md) | Copy items. One of: |
| [`arrange_items`](arrange_items.md) | Structure and stacking. action: |
| [`align_items`](align_items.md) | Align and/or distribute items. horizontal: "left" \| "center" \| "right"; vertical: "top" \| "middle" \| "bottom". |
| [`path_ops`](path_ops.md) | Path operations (results replace the inputs and become the selection). op: |
| [`layers`](layers.md) | Layers of the active document. Names may be "Parent/Child" paths; a bare name is looked up at any depth; "@active" / "@first" name the active / top layer; "Laye |
| [`artboards`](artboards.md) | Artboards of the active document. Rects are [x, y, w, h] with y = TOP, in session units, measured from the top-left of ARTBOARD 0 (stable: the active artboard c |
| [`swatches`](swatches.md) | Swatches of the active document. kind: global (default for add) \| spot \| process \| gradient. |
| [`fonts`](fonts.md) | Installed fonts. query (substring of PostScript or "Family Style" name) and/or family (exact) → [{name (PostScript), family, style}] (limit default 50); familie |
| [`styles`](styles.md) | Paragraph, character and graphic styles (kind, default "paragraph"). |
| [`place`](place.md) | Bring a file or SVG markup into the active document. |
| [`symbols`](symbols.md) | Symbols. action: "list" → [{name, instances}] · "create" (refs, name; the items become one instance, keep:true leaves them) · "place" (name, x, y, w?, h?, layer |
| [`menu_command`](menu_command.md) | Escape hatch: run an Illustrator menu command by its internal name (app.executeMenuCommand), e.g. "group", "expandStyle", "Live Pathfinder Add", "OffsetPath v22 |
| [`history`](history.md) | Undo or redo in the active document. One step = one earlier tool call (a whole batch is one step); a call cannot undo itself. action "undo" (default) \| "redo",  |
| [`run_script`](run_script.md) | Run ExtendScript in Illustrator on the active document in ONE call: a whole design in one script, details in small ones. |
| [`batch`](batch.md) | Run many tool steps in ONE call. steps: [{tool, args, artboard?}]; any tool except status, configure, preview, export, batch. "@n" = the items of step n whereve |
| [`preview`](preview.md) | Render the active document to a PNG. One of: artboard (default active), refs (pad), region [x,y,w,h]; max_px (1024); background; save_to. |
| [`export`](export.md) | Export the active document (left unchanged). format: pdf \| png \| jpg \| svg \| webp; artboards [indices] \| "all" (pdf default all, else active); refs (png); path: |
| [`preflight`](preflight.md) | Print checks of the active document in one pass (hidden and non-printing items skipped unless include_non_printing). |
| [`data_merge`](data_merge.md) | Variable data (certificates, badges, labels, cards): fill a template once per data row. |
| [`effects`](effects.md) | Live effects on items (editable later in Illustrator; lengths in session units, opacity 0-100). add: [{type, …}] in order: |
| [`scene`](scene.md) | Image → editable vector scene (pixel work here; image px until build). |
| [`events`](events.md) | What the designer does in Illustrator, reported by the Chandelier panel: selection (count, first 10 items with uuids — usable as refs — names, text), document ( |

<!-- tools:end -->

`events` exists only with `CHANDELIER_TRANSPORT=panel`. With `CHANDELIER_TOOLS` set, a `tools` tool also appears
(catalog, `query`, schema by `name`, `call` with `args`); it reaches the same tools documented here.

The examples were captured on a Russian-language Illustrator, so names Illustrator makes itself (the default paragraph
style, the default symbols) appear in Russian; in your Illustrator they are in its language.

## Keeping it current

What stays the same between releases, and on which systems Chandelier runs, is in
[docs/contract.md](../contract.md) (support policy and the 1.0 contract). `docs/api/contract.json` is the snapshot of
tools, parameters with their types, and error codes; unit test `contract` fails when a build breaks it
(`node scripts/contract.mjs` lists what, `--write` rewrites it after an addition or a planned break).

```sh
npm run build
node scripts/api-examples.mjs   # Illustrator running (and the panel open for the events examples, else PANEL=0)
node scripts/api-docs.mjs       # writes docs/api/*.md; --check only reports
```

A new or renamed parameter needs a line in [params.json](params.json); a new tool needs examples in
`scripts/api-examples.mjs`. The unit test `api-docs` checks both, checks that every example's arguments still pass the
current schema, and that the pages match the code.
