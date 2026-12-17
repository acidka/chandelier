# Issue #5: plan for the 0.8.11 field-report findings (and the 0.9.0 re-test)

Written 2026-12-15. Source: [issue #5](https://github.com/acidka/chandelier/issues/5), the reporter's comments
of 2026-12-15 15:42 (ranking of the 0.9.0 items) and 17:23 (live 0.8.11 run on macOS 27.3, Illustrator 31.0.0
Chinese UI, Node 26.7.0). Everything from the first report is shipped (0.8.10, 0.8.11); this page covers what the
second run found: 5 bugs (A1–A5), 7 capability gaps (B6–B12), 3 hardening ideas (C13–C15), and one refinement of
the planned error codes (O2+). Numbers follow the reporter's list.

Each finding was checked against the code on `develop` (9e0eeac). "Root cause" is what the code shows; "to
confirm" marks what needs a live repro.

## Constraint: the tool-list budget

The tool list is 62.3 of 62.5 KB (unit test). Every new parameter or description line below costs bytes, so:

- fixes that add **no schema** (A1–A4, A2's reply shape, B7, B8 warnings, C13, C15) ship first, in **0.8.12**;
- items that add parameters (B9, B10, B11, B12, C14) wait for **T1** (lean default or short/long descriptions) in
  **0.9.0**, or each pays for itself with a trim elsewhere.

## A. Bugs

### A1 🔴 One broken font breaks every font lookup (`GFKU`)

- **Seen:** 8 of 5,143 `app.textFonts` entries (`MiSans VF`, indices 0–7) throw `GFKU` on `.name` / `.style`.
  `fonts {query}`, `fonts {resolve}`, `create_text {font}` and `textFonts.getByName` all fail; `families_only`
  works because it reads only `.family`.
- **Root cause:** every font loop reads `.name` / `.style` without a guard:
  `src/runtime/core.jsx:488` (`commonFamilies`), `:496` (`getByName`), `:501–502` (`A.font` fuzzy loop);
  `src/runtime/colors.jsx:349–354` (`fonts`); `src/runtime/preflight.jsx:206` (`missing_font` uses `getByName`, so
  on such a machine **every** font can be reported missing: the reporter's "5 missing fonts" may be false).
- **Fix:**
  1. `A.fontList()` in core: one guarded pass `{i, name, family, style}`, cached per call; entries that throw are
     skipped and counted (`A.brokenFonts = {count, families}`).
  2. `A.font`: `getByName` in `try`; any failure (not only "not found") falls through to the guarded list.
  3. `fonts` and `commonFamilies` iterate `A.fontList()`; `fonts` replies `broken: N` and warns once:
     "8 installed font entries can't be read by scripts (MiSans VF): skipped".
  4. `preflight missing_font`: look names up in `A.fontList()`; a name found only among unreadable entries is
     reported as `unreadable_font` (warning), not missing.
  5. Also guard the readers of text runs (`textFont.name` in `get_items` runs, `document_info` fonts used).
- **Tests:** a test hook `A._fontAt(i)` (defaults to `app.textFonts[i]`) that a live test overrides to throw for
  index 0–2, then `fonts {query}`, `fonts {resolve}`, `create_text {font}`, `preflight` all succeed and report
  `broken: 3`. Lint (ES3).
- **Docs:** `docs/api` params for `fonts` (`broken`), preflight category; quirk row in
  `docs/research/illustrator-quirks.md` (unreadable variable-font entries, Illustrator 31). Size **S**.

### A2 🔴 Replies over 20,000 characters are cut mid-JSON

- **Root cause:** `src/tools/respond.ts:9–11` `clip()` slices the string and appends
  `… [truncated N chars …]`. Used by `respond()` (every runtime tool) and by `run_script` / `batch` replies.
- **Fix:** replace `clip()` with a JSON-aware `fitJson(value, budget)`:
  1. If `J(value)` fits, return it.
  2. Else find the largest array in the value (depth-first, by serialized size), keep the longest prefix that fits
     (binary search), and add a sibling `truncated: {path: "items", shown: 35, total: 110, hint: "ask for less
     (refs, limit, fields)"}`; tools with paging also get `next_offset`.
  3. Repeat while it still doesn't fit (several large arrays); a single huge string (path points, `contents`) is
     cut and marked `"…"` with `truncated.path` pointing at it.
  4. Last resort: `{truncated: {chars: N, hint}}`: always valid JSON.
- **Tests:** unit: random large replies (nested arrays, long strings, `get_items` shapes, `run_script` results)
  → `JSON.parse` succeeds and `length ≤ budget`; the reply-size script stays green.
- **Docs:** reply envelope section in `docs/api/README.md`; ⚠ breaking marker (D4): the text marker is gone,
  `truncated` is a field. Size **S**.

### A3 🟠 `ungroup {release_clip: false}` still destroys the clipping

- **Root cause:** `src/runtime/arrange.jsx:41–55`: `release_clip:false` only skips `clipping = false`; the
  children are still moved out and the group removed. A clipping path outside a clip group is not a mask, so
  Illustrator clears the flag. "Ungroup but keep the clip" can't exist; the schema text
  (`src/tools/arrange.ts:8`) promises it.
- **Fix:**
  - `release_clip: false` → clipped groups are **kept** (not ungrouped), listed in `kept_clipped: [uuid]` with a
    warning; plain groups in the same call are ungrouped as before.
  - `release_clip` not given and a group is clipped → **owner decision** (see below). Recommended: refuse
    (`E_ARGS`, nothing changed): "group 455 is clipped: release_clip:true removes the mask, false keeps the group".
  - Schema text: "clipped groups: release_clip:true releases the mask, false keeps them grouped".
- **Tests:** `test/live-bugs-*.mjs`: clipped group with each value of `release_clip`; read back `clipped`,
  `clipping`, item counts. Plain group unaffected.
- **Docs:** params.json, examples, ⚠ breaking marker if the default changes. Size **S**.

### A4a 🔴 PDF export fails on a localized Illustrator (`error 129`)

- **Root cause:** the default preset is the English name `[PDF/X-4:2008]` (`src/tools/export.ts:169, 178, 188`;
  passed in `src/runtime/export.jsx:90`). The Chinese Illustrator has only localized preset names, so
  `exportForScreens` fails with 129 and writes nothing.
- **Fix:**
  1. `export_prep` (`export.jsx:80`) also returns `presets: app.PDFPresetsList`.
  2. No `preset` given: `[PDF/X-4:2008]` if installed; else the first preset matching `/X-4/i`; else `""`
     (Illustrator's default). The reply says which: `preset_used`, plus a warning when it isn't X-4.
  3. A `preset` given but not installed → refuse before exporting (`E_ARGS`, did not run) with the installed
     names.
  4. Same path for `documents save {export: [{format: "pdf"}]}` and `data_merge {mode: "files"}`.
- **Tests:** unit with a fake preset list (English, localized, none); live: bogus preset → listed error, no file.
- **Docs:** export params (default described as "PDF/X-4 preset, whatever it is called"). Size **S**.

### A4b 🟠 `background: "transparent"` PNGs sometimes have no alpha

- **Root cause:** first guess wrong: `decodePng` / `encodePng` / `resize` already keep alpha (`Img.a`), so the
  shrink path is fine. Illustrator itself writes RGB (colour type 2) for some transparent captures (quirk C39).
- **Fix:** after a transparent PNG export (artboards or refs), a file that isn't RGBA is re-saved as RGBA in Node
  (`ensureRgbaPngFile`). Opaque backgrounds unchanged.
- **Tests:** unit: RGBA round trip and shrink keep alpha; live: `export {refs: [a, b], each: true, dpi: 300,
  background: "transparent"}` with one item that fills its box → both files colour type 6. Size **S**.

### A5 🟠 Persistent `MRAP` on some rasters (fresh `place` and fixture C)

- **Seen:** `modify_items {x}` and `align_items` on a freshly placed raster fail with MRAP, also after 2.5 s;
  fixture C's raster fails `get_items` and `refs` export; `modify_items {opacity}` on a raster works.
- **What the code says:** `place {embed}` (`src/runtime/place.jsx:114–121`) re-finds the item as
  `c.rasterItems[0]` after `embed()`; position and bounds reads go through `A.out` / bounds helpers. Opacity works
  and bounds-based calls fail, so the likely trigger is a **bounds read** (`visibleBounds` / `geometricBounds` /
  `position`) on certain rasters (colour mode, 16-bit, profile, very large or off-canvas). Not reproduced here
  (Illustrator 29.1).
- **Plan:**
  1. Live repro matrix: place RGB/CMYK JPEG, 16-bit PNG, PNG with alpha, PSD, TIFF, huge image, off-artboard;
     embedded and linked; then `get_items`, `modify_items {x}`, `align_items`, `export {refs}`. Probe each property
     with a guarded `run_script`.
  2. Ask the reporter (they offered) for fixture C's raster properties or a minimal file.
  3. Fix by what the repro shows: a fallback bounds source (`boundingBox` / `matrix` × pixel size) when the bounds
     read throws; per-property `try` in `A.out` so one unreadable property doesn't fail the whole read.
  4. Persistent MRAP (fails after the runtime's retries) gets its own code `E_MRAP` with `retried: n` and the hint
     to use `status {restart}` (O2).
- Size **M**, blocked on a repro.

## B. Capabilities

### B6 Glyph coverage check in `preflight` (missing CJK / rare characters) — done in 0.8.12

- **Spike (Illustrator 29.1):** `TextFont` has no file path (`location` undefined; its properties are `name`,
  `family`, `style`, `axisVector`). With Missing Glyph Protection on, Illustrator moves a character the font lacks to a
  fallback font by itself (中 in ArialMT → KozGoPr6N-Regular); a character the fallback lacks too renders as an empty
  box (checked in a PNG export). `characters` / `textRanges` count UTF-16 units like `contents` (quirk C40).
- **Done:** `src/fontfiles.ts` indexes the installed font files by PostScript name (OpenType/TrueType, collections,
  variable-font instances; system, Adobe, Illustrator's own and Adobe Fonts folders; cached in
  `~/.chandelier/font-index.json`: 3 058 faces, 0.26 s to build, 0.1 s cached, then in memory for 5 minutes) and
  reads a face's cmap (formats 4 and 12). The runtime sends each frame's distinct characters, its own fonts (those of
  its ASCII characters) and the font of each non-ASCII character (≤ 3 000 reads per preflight). `missing_glyph`
  (error): characters with no glyph in their font (empty boxes), and characters moved to a fallback font. Fonts
  without a readable file (missing, Type 1, `.dfont`) are noted, not guessed at.

### B7 Blank-output warning in `export`

- After a raster export (PNG via `decodePng`, JPEG via `jpeg-js`), sample a grid of pixels; one colour (or fully
  transparent) → `blank: true` and a warning "artboard 1 exported as one colour (#ffffff): nothing printable on
  it?". WebP: skipped. No new parameter. Size **S**.

### B8 Point text that grows past its artboard

- **Root cause:** `A.overset` (`src/runtime/text.jsx:63`) covers area and path text only; point text can't overset,
  it just grows (126 → 504 pt on a 232 pt artboard, no warning).
- **Fix (0.8.12, no schema):** after `create_text` / `edit_text`, point text whose box leaves its artboard →
  `off_artboard: [uuid]` and a warning with the overhang in session units; `edit_text` also warns when a point
  frame grows by more than 50 %. `preflight off_artboard` (`src/runtime/preflight.jsx:322`) flags only items
  entirely off every artboard; add text that is partly outside its artboard (same category, "crosses the edge").
- **Later (after T1):** `edit_text {max_width}`: shrink horizontal scale (down to 80 %), then size, to fit. Size
  **S** + **S**.

### B9 `find_items` attribute filters

- `src/tools/inspect.ts:14–20` and `src/runtime/core.jsx:922`: add `filled`, `stroked` (paths, compounds, text),
  `clipped` (groups) and `clipping` (paths) booleans. Unit test of the filter, api examples. Schema cost ~150 bytes
  → after T1. Size **S**.

### B10 `place` production controls

- **Effective PPI readback** (no parameter): `place` and `get_items` for rasters / placed images return
  `ppi: [x, y]` (pixel size ÷ placed size); `place` warns below 300 ppi in a CMYK document (the `low_res` rule).
- **`fit: "contain" | "cover"`** with `w` and `h` (after T1): contain = today's `keep_ratio`; cover = fill the box
  and clip with a rectangle (clip group, named after the image).
- **Pre-resize to a target ppi:** ✅ 0.10 (2026-12-17): `place {max_ppi}`, RGB PNG/JPEG resampled in Node (`src/resample.ts`), colour profile kept, embedded.

### B11 Cross-document copy and safer `data_merge`

- **`duplicate_items {to_document: name | path}`** (after T1): `item.duplicate(target layer)`, same position
  relative to the artboard, target layer by name or the active one; the unsaved-document guard applies to the
  target. Swatches and styles come along (Illustrator's behaviour; verify). Size **M**.
- **`data_merge` (0.8.12, no schema):**
  - `dry_run` with `template.fields: []` → warning "no {{field}} placeholders and no item named {{field}}: nothing
    would change" (`src/tools/data_merge.ts:60`); the real run refuses the same case.
  - `mode: "grid"` (`src/runtime/merge.jsx:186–207`): the new artboard is the template's size (W × H), while cells
    step by `dx`, `dy`; with a card-sized artboard, cells fall outside. Compute every cell's bounds; cells outside
    the artboard → `outside: [row numbers]` and a warning ("the template artboard is the sheet: make it hold
    cols × rows cells, or lower dx/dy"); `dry_run` reports it too. Size **S**.

### B12 One-step contour

- `path_ops {op: "contour"}`: unite the inputs, fill none, stroke (default 1 pt black, or `stroke`,
  `stroke_width`), optional `offset`; one call instead of four. All `path_ops` replies that replace items gain
  `replaced: {old_uuid: new_uuid}` (today `unite` changes the uuid silently). After T1 for the op; `replaced`
  now. Size **S**.

## C. Hardening

### C13 ES3 check before `run_script` runs

- Move the core of `scripts/lint-jsx.mjs` to `src/es3lint.ts` (the script imports it); `acorn` moves from dev to
  runtime dependencies (no dependencies of its own) — **owner decision**.
- `run_script` and `batch` `run_script` steps: strip `#target` / `#include` lines, parse as ES3 (function body,
  `return` allowed). A parse error → refuse before dispatch: `E_ES3`, did not run, line and column in the user's
  code, hint ("`let` → `var`").
- Library calls (`.map`, `.forEach`, `JSON.`, `Object.keys`, `.trim()`) can't be told apart from the user's own
  helpers statically: no refusal. When Illustrator then fails with "is not a function" / "JSON is undefined", the
  error gets the ES3 hint and the line. No new parameter. Size **S**.

### C14 Document state after a write

- Free (no parameter): `run_script` / `batch` already return `saved`; add a warning when the active document after
  the call differs from the one before (name or path: `saveAs`, a switch), and return `doc_after: {name, path}`
  then.
- Opt-in (after T1): `batch {check_doc: true}` / `run_script {check_doc: true}` → `doc_delta` of
  `{top, groups, rasters, placed, text, artboards}` counts before and after (collection `.length`s, cheap on 27k
  items: measure). Size **S**.

### C15 Blind-retry breaker

- Server-side, per process: key = tool + hash of the arguments (minus `key`, `timeout`, `retries`). 3 identical
  failures in a row, or 5 failures of that key in 10 minutes → refuse with `E_RETRY_LIMIT` (did not run): "this
  exact call failed 3 times (last error …): change something, or status {restart} if Illustrator is unstable".
  A success or a different call resets it. MRAP retries inside one call don't count.
- `configure {retry_limit: 0}` turns it off (pipelines that handle retries themselves). Default on — **owner
  decision**. Size **S**.

## O2+ Error codes that say whether the script ran

The reporter's main request for O2 (production plan): each code states if Illustrator ran anything.

- Every error reply: `code` and `ran: "no" | "maybe" | "yes"` (yes = the script started and failed, partial
  changes possible; `history undo` applies).
- `ran: "no"`: `E_ARGS`, `E_EXPECT_DOC`, `E_UNSAVED_GUARD`, `E_STYLE_READ`, `E_ES3`, `E_RETRY_LIMIT`,
  `E_KEY_UNKNOWN` (repeat refused), `E_BRIDGE_CONNECT` (no connection before dispatch).
- `ran: "maybe"`: `E_TIMEOUT`, `E_BRIDGE_LOST` (connection dropped after dispatch) → reconcile with
  `status {call}`.
- `ran: "yes"`: `E_SCRIPT` (thrown in user code), `E_MRAP`, `E_ILLUSTRATOR` (other Illustrator errors).
- Today `run_script` already tells `unknown` from `failed` (`r.bridge` → `outcome: 'unknown'`,
  `src/tools/run_script.ts:150`); O2 splits `E_BRIDGE` along the same line.
- A table in `docs/api/README.md`; a unit test that every error path in `src/tools` returns a listed code.

## D. Docs left from the first report

- **Pairing with Adobe's native Illustrator MCP** (first report § 1 and P1 #4): not in the docs yet. A section in
  `docs/api/README.md` (several clients): Chandelier as the single writer, the native MCP read-only; the panel
  socket doesn't compete for the MCP session, a second stdio MCP client does (the reporter's measurement).
- **Server/panel compatibility table** (P2 #10): with R4 in the production plan.

## Order

**0.8.12** (fixes, no new parameters; ⚠ marker for A2 and A3):

1. A1 fonts · A2 JSON-safe truncation · A4a PDF preset · A4b PNG alpha
2. A3 ungroup (after the owner's decision on the default)
3. B7 blank warning · B8 point-text warning · B11 `data_merge` warnings · B12 `replaced` uuids
4. C13 ES3 parse check · C14 document-switch warning · C15 breaker
5. D pairing docs · A5 repro matrix started (and the request to the reporter)

**0.9.0** (with O2, T1 from the production plan):

6. O2 with `ran` (O2+) · T1 → then B9 filters · B10 `ppi` and `fit` · B12 `contour` · C14 `check_doc` ·
   B8 `max_width` · A5 fix
7. B6 spike → glyph check if `TextFont.location` works

**Before 1.0, by demand:** B11 cross-document copy · B10 pre-resize.

## Owner decisions (2026-12-15)

1. **A3:** a clipped group without `release_clip` is refused (breaking, marked ⚠ in the release row).
2. **C13:** `acorn` is a runtime dependency.
3. **C15:** the breaker is on by default (`CHANDELIER_RETRY_LIMIT=0` turns it off).
4. **Release:** the fixes ship as **0.8.12**.

## Status (2026-12-17): all done, released in 0.8.12, 0.9.0 and 0.9.1

The reporter's 0.9.0 re-test on Illustrator 31.0.0 `zh_CN` (macOS 27.3, comment of 2026-12-17 07:52) confirmed A1
(GFKU fonts, and the "5 missing fonts" were false positives), A2, A3, A4a, A4b, A5 on fixture C, B6–B10, B12, C13–C15
and O2+: 48 of 48 targeted checks, their regression suite 14 of 14, the P2 parity PNG byte-identical. Their four
minor observations, answered on the issue the same day:

| # | Observation | Outcome |
|---|---|---|
| 1 | A malformed ref (`"__nope_a1__"`) → `E_ILLUSTRATOR` | `Unknown reference` is now `E_ARGS` (`ran: "no"` in a plain tool call) — 0.9.1 |
| 2 | A `run_script` batch step returning `{ok:false}` → `E_INTERNAL` | The step carries `code: "E_SCRIPT"` and the batch error uses it — 0.9.1 |
| 3 | `status {call}` has two reply shapes | Not by tool: a keyed call answers from the log, an unkeyed one from Illustrator's record. Documented in the [API overview](api/README.md); one shape in the 1.0 contract (D3) |
| 4 | `get_tree` has no `has_more` / `has_note`; `preview` writes no file without `save_to` | No change: neither ever did (the booleans were the reporter's own) |

Left open then, done in 0.10 (2026-12-17): B11 `duplicate_items {to_document}` and B10 resampling to a target ppi, `place {max_ppi}` (RGB PNG/JPEG only, colour profile kept; quirk C44). Live: `test/live-010.mjs`.

## Status (2026-12-16)

0.9.0 items done (O2+ `ran`, B8 `max_width`, B9 filters, B10 ppi/cover, B12 contour, C14 `check_doc`) and A5 fixed: a
uuid ref to a placed image came back as a fake GroupItem (quirk C42); checked live by `test/live-090.mjs`. The
reporter's fixture C on Illustrator 31 is still to confirm.

### 2026-12-15

0.8.12 scope done: A1–A4, B7, B8 (warnings), B11 (`data_merge` warnings), B12 (`replaced`), C13 (parse check), C14
(switch warning), C15, the pairing docs. Checked live by `test/live-issue5.mjs` (Illustrator 29.1, ru_RU, macOS).
B6 too (below). Open: A5 (bug #44), the 0.9.0 items. Differences from the plan above: the ES3 refusal is JSON (`{error, line,
column}`) like Illustrator's own errors; the library-call hint matches the name in Illustrator's message, which is
localized (`a.map не является функцией`); the breaker keeps failures across a success (a pass/fail loop is caught by
the 10-minute window).

## For each item (repo rules)

Unit tests; live checks in the matching `test/live-*.mjs`; `docs/api/params.json` + `node scripts/api-examples.mjs`
+ `node scripts/api-docs.mjs` for every tool change; `docs/bugs.md` rows for A1–A5 (found 2026-12-15, issue #5);
the roadmap section for issue #5 reopened with these items; a CHANGELOG development-log row per change; README and
its translations if the tools table or numbers change; `npm run lint:jsx`, `node scripts/schema-size.mjs` and
`node scripts/reply-size.mjs` green.
