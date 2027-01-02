# Chandelier: features

[← README](../README.md)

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
  [PerfectVector's public tracer benchmark](research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 images, 2026-12-31): 7 399 anchors and 99.17 % pixel match in 0.12, from 98.81 % in 0.8 and 19 118 and 96.82 % in 0.6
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
  zigzag, warp, transform copies…), fades with an opacity mask, symbols, image trace. Arabic, Hebrew and Indic text is
  set right by itself.
- **Layout and hand-off.** Tab stops with leaders, text that flows through several frames, relinking images, and
  `documents {action: "package"}`: a folder for the printer with the file, its links and a report. Several agents can work
  at once, each in its own document (`doc` on every call).
- **Safe by design.** Never launches Illustrator unless asked, never touches documents it didn't create or wasn't
  asked to change, removes what a failed call created, retries Illustrator's transient errors, and explains crashes
  and timeouts in plain words (and whether the timed-out call finished).
- **Side by side with you** *(since 0.5; out of experimental in 0.9)*. The [Chandelier panel](panel.md) puts a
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
| Panel mode only | `events` — what you select and write in the [panel](panel.md); answers in the panel |

Coordinates in every tool: `[x, y, w, h]` from the artboard's top-left, y down, in the session's units (pt, mm, in
or px). Full catalogue: [plan § 6](plan.md#6-tool-catalogue); parameters, replies and request/response examples of every tool: [API reference](api/README.md); how agents should use them:
[agent guide](agent-guide.md).

## Why

Driving Illustrator from an agent used to mean a choice: write ExtendScript files (fast, but blind and fiddly) or
call an MCP server tool by tool (convenient, but hundreds of slow calls). Chandelier is both: typed tools, batches and
a full scripting escape hatch over one fast connection, plus the print features real jobs need.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="assets/readme/speed-light.svg" width="100%">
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
Methods, every run and the caveats (one run per arm for the latest numbers): [benchmarks](research/benchmarks.md).
