# Competitors

Update 2026-11-23: four more community servers (Joystiick, jinkeda, gherardo200-glitch, kahrcitect), Adobe's AI Assistant and its local MCP preview (MAX 2026, private beta early 2027) are compared in [feature-gaps.md](feature-gaps.md).

Update 2026-12-22: `zachshallbetter/adobe-mcp` (308 Illustrator tools, one call per tool, checked statically) and ArtCraft's VectorCraft, an open-source Illustrator-style editor with its own MCP server, are in [adobe-mcp-servers.md](adobe-mcp-servers.md).

Update 2027-01-01: `ie3jp/illustrator-mcp-server` reached **1.15.0** (PRs #67–#92, late Dec 2026 – Jan 2027). Merged
fixes include `DONTDISPLAYALERTS` for background saves and text (#67, #70), missing-folder check on `save_as` (#68),
space-safe PNG/JPG filenames (#71), South Asian `optycaComposer` for Indic text (#73), paragraph default-reset
workaround (#75, #91), IDs moved from `note` to tags (#87), `.ai` ICC-profile/settings preservation via menu Save and
`embedICCProfile = true` (#88), and ZWJ/ZWNJ escaping (#92). Open feature PRs (#74, #77–#83) propose dashed strokes /
blend modes / paragraph spacing, inline `text_ranges`, drop shadow, Pathfinder, `extract_artboard` /
`replace_artboard`, `check_text_fit`, `apply_effect` (with 15 warp styles) + `fade_object` (PDF `/SMask` opacity mask),
and `image_trace`. Chandelier already had ZWJ/ZWNJ escaping (`src/transport/ascii.ts`), `DONTDISPLAYALERTS`, parent
`mkdirSync`, `PageItem.uuid`, `edit_text {ranges}`, Pathfinder, image trace, and 11 live effects; we adopted the real
Illustrator bug fixes (#88 → C51, #75/#74 → C52, issue #54 multi-stop gradients → C53, PR #51 SVG UTF-8 encoding) on
2027-01-01 and added the 5 new feature ideas (`warp`, `fade` opacity mask, `optycaComposer`, artboard `extract`/`replace`,
and `outside_shape`/`cut_by_clipping_mask` preflight) to [roadmap.md](../roadmap.md).

Researched 2026-11-22.

## 1. `ie3jp/illustrator-mcp-server` (independent, MIT)

- Repo: <https://github.com/ie3jp/illustrator-mcp-server>
- Version: npm/latest **1.14.0** (2026-11-11). The owner's setup runs 1.13.0.
- 66 tools, macOS (osascript) and Windows (PowerShell COM), ~720 unit tests, MCP registry listing, `.mcpb` bundle.

### How it runs a tool (from `src/executor/jsx-runner.ts`, `file-transport.ts`)

Per call:
1. Write 4 temp files: params JSON, the JSX, an AppleScript runner, and later the result.
2. Spawn `osascript <runner.scpt>`. That compiles AppleScript and loads Illustrator's scripting dictionary.
3. Illustrator parses `common.jsx` (**1 220 lines** of helpers) + the tool script.
4. The JSX reads params from a file and writes the result to a file; Node reads it and deletes the files.
5. A `p-limit(1)` queue serialises all calls.

Result: **~366 ms median per call** even for a trivial read ([benchmarks](benchmarks.md)). Responses are
pretty-printed JSON (`indent 2`), which costs extra tokens on every call.

### Strengths (worth learning from)
- Broad feature list, including prepress (separations, overprint, trap strokes, crop marks).
- Many edge-case fixes and tests (e.g. MRAP recovery in 1.13, nested-ternary test).
- Windows support.
- Clear error messages for AppleEvent errors (-1712, -2741).

### Weaknesses
| Weakness | Effect |
|----------|--------|
| Process spawn + helper parse per call | ~366 ms/call; slow multi-step work |
| No batching; one object per call | 365 calls for a 12-page calendar (owner's benchmark) |
| Text uses plain CMYK only; no paragraph styles; no global swatches; no bleed on new documents | Files aren't real print templates |
| Coordinate conventions differ between tools (A7, A9) | Artboards land in the wrong place |
| Non-atomic text creation (A8) | Orphan objects after errors |
| No activation before save/export (A10) | Hangs when Illustrator is in the background |
| PDF bleed ignored (A1), false spot colours (A2), non-printing layers checked (A3) | Print checks unreliable |
| **Maintenance pace** | Our PRs #59–61 open since 2026-11-11, no review yet. Upstream merges in batches: PRs from early Sept merged 2026-09-25; a dependabot PR from 2026-09-29 merged 2026-11-10 (6 weeks) |

## 2. Adobe's official Illustrator MCP (beta)

Source: Adobe Help, "Connect Adobe Illustrator (Beta) to AI tools" and "Work with Adobe Illustrator (Beta) documents
from AI tools" (helpx.adobe.com, updated 2026-04-28).

- Only in **Illustrator (Beta)**, not the stable app the owner uses (29.1). Set up from the beta's *MCP & Tools* menu;
  a per-installation auth key.
- Clients named: Cursor, Claude Code, Codex.
- Capabilities (per the help page): documents and artboards (create, open, list, switch, manage artboards);
  inspection (size, position, colours, typography, preview images); layers and groups (create, move into, stacking
  order, clipping masks); selection and transforms (select, move, scale, rotate, align, space); art and text
  (duplicate, delete, rename, **simple** text edits, appearance); export (PNG, JPEG, SVG, PDF).
- **Every change is proposed and must be accepted** in Illustrator — safe, but slow for building documents.
- Not documented: raw tool schemas, scripting/escape hatch, styles, swatches, prepress, GA date.

**Why it's not enough:** beta app only, no scripting escape hatch, no print features, approval click per change.
**What to watch:** when it reaches the stable app, re-check its tool list and speed, and add it to the benchmark.

**Update 2026-12-17 (field report, [issue #5](https://github.com/acidka/chandelier/issues/5)):** a production user runs
Adobe's MCP on **Illustrator 31.0.0** (HTTP on `127.0.0.1:18412`, Bearer key, 47 tools: `ListDocuments`, `FindObjects`,
`ListArtboards`, `GetCanvasStructure`, `CapturePreview`, …) as a read-only plane next to Chandelier, which does every
write; its whole-tree call returned very large payloads or failed on layers with 700+ objects. A second stdio MCP
client on the same Illustrator fought it for the session; Chandelier's panel socket did not. Not yet checked by us
(no Illustrator 31 here); the pairing is in the [API overview](../api/README.md).

## 3. Platform outlook

- **CEP** panels still work in Illustrator 2025; no end date announced for Illustrator.
- **UXP** for Illustrator: Adobe's migration page lists a private beta by MAX 2026, **public beta Q2 2027**, GA Q4 2027.
  Third parties can't build Illustrator UXP plugins yet.
- **ExtendScript via Apple Events** (what we and the competitor use) remains the supported scripting path today.

## Tool parity map

Competitor tool → our tool (see [plan §6](../plan.md#6-tool-catalogue)). Status: ✅ done, ⏳ planned, 🧊 later, ➖ covered differently. **After phase 2 (2026-11-22) every core competitor tool has an equivalent**; prepress, symbols, recipes and variable data followed by 0.3 (statuses checked 2027-01-02).

| Competitor | Ours | Status |
|-----------|------|--------|
| `get_document_info` | `document_info` | ✅ P1 |
| `get_document_structure`, `get_layers`, `get_groups` | `get_tree`, `layers list` | ✅ P1/P2 |
| `get_artboards` | `artboards list` | ✅ P2 |
| `get_selection`, `select_objects` | `selection` | ✅ P1 |
| `find_objects`, `get_path_items`, `list_text_frames`, `get_images` | `find_items` (type filter) | ✅ P1 |
| `get_text_frame_detail` | `get_items` | ✅ P1 |
| `get_colors`, `manage_swatches`, `replace_color` | `swatches`, `modify_items` (bulk recolour via `find_items` + refs) | ✅ P2 |
| `get_effects` | `get_items` (opacity, blend; live effects aren't readable from scripts) | ✅ P1 |
| `get_symbols`, `place_symbol` | `symbols` | ✅ 0.2.1 |
| `get_guidelines` | `find_items {guides: true}` | ✅ P3 |
| `list_fonts` | `fonts` | ✅ P2 |
| `list_text_styles`, `apply_text_style` | `styles` | ✅ P2 |
| `list_graphic_styles`, `apply_graphic_style` | `styles` | ✅ P2 |
| `get_overprint_info`, `get_separation_info` | `preflight` / `document_info` | ✅ P3 |
| `extract_design_tokens` | `run_script` recipe / later tool | 🧊 |
| `check_contrast`, `check_text_consistency` | `preflight {contrast, tokens}` | ✅ 0.2.1 |
| `convert_coordinate` | ➖ not needed: one convention everywhere | ➖ |
| `create_document`, `open_document`, `save_document`, `close_document` | `documents` | ✅ P1 |
| `create_rectangle`, `create_ellipse`, `create_line` | `create_shape` | ✅ P2 |
| `create_path` | `create_path` (+ SVG `d`) | ✅ P2 |
| `create_text_frame`, `create_path_text` | `create_text` | ✅ P2 |
| `create_gradient` | `swatches` (gradients) | ✅ P2 |
| `modify_object` | `modify_items` | ✅ P2 |
| `duplicate_objects` | `duplicate_items` | ✅ P2 |
| `delete_objects` | `delete_items` | ✅ P2 |
| `group_objects`, `ungroup_objects`, `set_z_order`, `move_to_layer` | `arrange_items` | ✅ P2 |
| `align_objects` | `align_items` | ✅ P2 |
| `convert_to_outlines` | `path_ops` | ✅ P2 |
| `manage_layers` | `layers` | ✅ P2 |
| `manage_artboards`, `resize_for_variation` | `artboards` (+ `transform_items` scale) | ✅ P2 |
| `place_image`, `manage_linked_images` | `place`, `find_items {type: placed}` | ✅ P2 |
| `import_svg_as_editable` | `place` (SVG markup) | ✅ P2 |
| `undo` | `history` | ✅ P2 |
| `export`, `export_pdf` | `export` | ✅ P3 |
| `preflight_check` | `preflight` | ✅ P3 |
| `create_crop_marks`, `make_trap_stroke`, `toggle_prepress_view` | `artboards {action:"crop_marks"}`; `path_ops {op: "trap_stroke" \| "trap"}`; `preview {plate}` for separations | ✅ |
| `place_color_chips`, `place_style_guide` | `run_script {recipe: "color-chips" \| "style-guide"}` | ✅ 0.2.1 |
| `manage_datasets` | `data_merge` | ✅ 0.3 |
| `set_workflow` | `configure` | ✅ P1 |
| `set_illustrator_version` | `CHANDELIER_APP` (environment variable) | ✅ |
| — (none) | **`batch`, `run_script`, `preview` (region/items), `duplicate_items` to artboards, `transform_items` step-and-repeat, `styles create`, global swatches, bleed, SVG path data, `path_ops` Pathfinder** | ✅ ours only |
