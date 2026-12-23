# InDesign UXP server, adobe-mcp and ArtCraft: what we can learn (2026-12-22)

Read from source on 2026-12-22; nothing was installed or run. Items taken are on the [roadmap](../roadmap.md#from-other-adobe-servers-2026-12-22).

## The three projects

| Project | What it is | State |
|---------|------------|-------|
| [theloniuser/indesign-uxp-server](https://github.com/theloniuser/indesign-uxp-server) (MIT, 116 stars) | ~130 InDesign tools: MCP server → HTTP → WebSocket → UXP plugin → `new Function(code)` | One tool = one call, no batch. Open issues: tools that reach only page 1, ignored parameters, `export_images` calling an API that doesn't exist |
| [zachshallbetter/adobe-mcp](https://github.com/zachshallbetter/adobe-mcp) (MIT, 66 stars) | One server per Adobe app on a shared core, and a suite. **Illustrator: 308 tools** (0.9.2), a direct competitor | Broadest Illustrator list so far. Its status page says the Illustrator tools are checked statically; live validation is pending |
| [storytold/vectorcraft](https://github.com/storytold/vectorcraft) (MIT or Apache-2.0, 12.7 k stars, 0.27.0) | ArtCraft's open-source Illustrator-style editor in Rust: macOS, Windows, Linux, web | Calls itself alpha, ~65 % ready for real work. Has its own MCP server, a JSON control channel and an Illustrator-compatible script engine |

## Already on par or ahead

Persistent bridge, `batch`, brief replies, tool budget (308 tools against our 62.5 KB list limit), live suites as a release
gate, stable error codes, one call = one undo step, trapping, print checks. Their late fix "confirm the PDF was
really written" isn't needed here: `export` writes into an empty temp folder and fails when no file appears.

## Worth taking

| Idea | Theirs | For us |
|------|--------|--------|
| Package for the printer | InDesign `package_document` | Illustrator has no script call for it: save a copy, copy the linked files next to it, relink the copy, write a report. Font files can't be collected (C40: no file path), so the report lists them |
| Relink | adobe-mcp `relink_images`: one file, every placement of it, or missing links found by name in a folder | `preflight` reports `broken_link`, but only `data_merge` can relink today |
| Tab stops, threaded text | adobe-mcp `set_tab_stops`, `thread_text_frames` | Price lists and menus with leaders and decimal alignment in one text frame; text flowing between columns or pages |
| Menu command check | adobe-mcp refuses names outside a list of 859 | Illustrator ignores an unknown name silently, so a typo in `menu_command` looks like success. Data: AiCommandPalette and AiMenuObject (both MIT) |
| One-step Actions | adobe-mcp writes a temporary `.aia`, plays it without its dialog, unloads it | Reaches what the object model can't: Simplify, blend steps, flatten transparency. Parameter codes come from published scripts. **Spike 2026-12-23: all three work** ([result](#one-step-actions-spike-result-2026-12-23-works)) |
| Object-model lint | adobe-mcp checks every generated script against Illustrator's type definitions | Our ES3 lint doesn't catch a misspelled property in `src/runtime` |
| InDesign handoff | adobe-mcp suite: place an artboard as a linked `.ai`; copy swatches with exact values | Useful for brochures; needs an InDesign bridge, so later |

## One-step Actions: spike result (2026-12-23): works

Illustrator 29.1.0 ru_RU, macOS 27.2.1, Node 22.23. A script writes a one-event `.aia`, `app.loadAction`, `app.doScript`,
`app.unloadAction`, all in one call. No dialog opened, the list of saved action sets was the same afterwards, and each took
70–130 ms. Parameter codes from adobe-mcp's sources (its NOTICE names the scripts they come from), all with `/hasDialog 1 /showDialog 0`:

| Command | Event | Parameters (key: type value) | Seen |
|---------|-------|------------------------------|------|
| Simplify | `ai_plugin_simplify` | `rdge` 1919182693: unit real, precision %, unit 592474723 · `amnt` 1634561652: unit real, corner angle °, unit 591490663 · `smth` 1936553064: boolean, straight lines · 1936552044: boolean 0 | A wave of 120 points: precision 10 → 5 points (largest miss 4.2 pt), 30 → 30 (0.21 pt), 60 → 61 (0.005 pt), 80 → 118. The path keeps its uuid and name. Straight lines at 50 % changed nothing on it |
| Blend steps | `ai_plugin_liveblend` | 1835363957: enumerated 5 "Specified Steps" · 1937007984: integer, steps · 1919906913: enumerated 0 page / 1 path | After the menu command `Path Blend Make`, 5 steps; `Path Blend Expand` then gives a group of 7. The blend itself is a `PluginItem` |
| Flatten transparency | `ai_plugin_flatten_transparency` | 1920169082: integer 100 · 1919253100: unit real, ppi, unit 592342629 · 1869902968, 1869902699, 1667463282: boolean 1 | Two overlapping CMYK rectangles, one at 50 %: three opaque paths, overlap `cmyk(49.8,0,50.2,0)` |

With nothing selected the action does nothing and reports nothing, so a tool has to check the selection itself. Not
checked: Windows, Illustrator 30 and 31, spot colours and overprint through the flattener, very large paths.

## Lessons for our UXP transport (when Illustrator opens UXP)

From the InDesign server's issues and fixes: `host` in the manifest must be an array; connect when the plugin loads, not
when its panel is shown; the newest socket replaces the old one, and an old socket closing must not drop it; collections
need `.item(n)`; `require` has to be passed into `new Function` code; run the bridge inside the server process, since
spawning `node` fails under Claude Desktop.

## ArtCraft support

ArtCraft is a family of open-source apps; **VectorCraft** is the one that matches Illustrator. Two ways in:

1. **Tool by tool over the control channel**, as adobe-mcp does: about a dozen tools mapped by hand (rectangle, ellipse,
   open, save, export, undo). Not for us: it would be a second implementation of every tool.
2. **Our runtime in VectorCraft's script engine** (recommended). `script.run {source}` runs ES5.1 scripts against an
   Illustrator-style object model (`app.activeDocument`, `pathItems`, `textFrames`, swatches, styles, `placedItems`,
   `saveAs`, `exportFile`, `executeMenuCommand`), and `#targetengine <name>` keeps globals between runs, which is what
   `$.global.AIA` needs. Support then means one more transport under the same tools.

Facts for the spike (from its `docs/mcp.md` and `docs/control-protocol.md`):

- JSON lines on `127.0.0.1`, token first; the open window publishes its port and token file when the user turns on
  *Let AI agents use this window*. `vectorcraft-cli` also runs headless.
- Limits: 64 MiB heap per named engine, 1 000 000 000 instructions per run by default, 60 s per control request, files
  only inside the agent folders.
- `applyEffect` was not found in its script sources, so `effects` and `path_ops` that use live effects probably need its own commands.
- Its `script.check` lists what a script needs without running it: the first step is to run it on our runtime source.

Risks: alpha software that changes daily; print output (PDF/X, overprint, spots) must be measured, not assumed.
Headless Linux runs would be a gain Illustrator can't give (tests, pipelines).

## Not taking

- **Hundreds of tools**: against our tool-list budget; actions on existing tools and `run_script` cover it.
- **Falling back to another app on its own** (adobe-mcp sends calls to VectorCraft when Illustrator is closed): a job must not land in a different app without the user choosing it.
- **An allowed-folders setting**: `run_script` can reach any file, so it would promise safety it doesn't give.
- **Tests as a Claude Code Stop hook**: CI and the live release gate already do this.
