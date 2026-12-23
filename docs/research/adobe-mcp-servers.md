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
| Package for the printer | InDesign `package_document` | **Done 2026-12-23:** `documents {action: "package"}`. Illustrator has no script call for it: save a copy, copy the linked files next to it, relink the copy, write a report. Font files can't be collected (C40: no file path), so the report lists them |
| Relink | adobe-mcp `relink_images`: one file, every placement of it, or missing links found by name in a folder | **Done 2026-12-23:** `modify_items {link}` with a file or a folder, and `"file:Logo*"` refs for every placement of one |
| Tab stops, threaded text | adobe-mcp `set_tab_stops`, `thread_text_frames` | **Done 2026-12-23:** `tabs` and `flow`. Price lists and menus with leaders and decimal alignment in one text frame; text flowing between columns or pages |
| Menu command check | adobe-mcp refuses names outside a list of 859 | **Done 2026-12-23**, differently: Illustrator doesn't ignore a wrong name, it fails with the "transient" MRAP error (quirk C45), so `menu_command` runs any name (a plug-in's may be missing from the list) and turns that error into the nearest known names. Data: AiCommandPalette and AiMenuObject (both MIT) |
| One-step Actions | adobe-mcp writes a temporary `.aia`, plays it without its dialog, unloads it | Reaches what the object model can't: Simplify, blend steps, flatten transparency. Parameter codes come from published scripts. **Spike 2026-12-23: all three work** ([result](#one-step-actions-spike-result-2026-12-23-works)) |
| Object-model lint | adobe-mcp checks every generated script against Illustrator's type definitions | **Done 2026-12-23**, without a dependency: `npm run lint:jsx` checks property names against those in Adobe's own `omv.xml` (installed with Illustrator; names in `scripts/illustrator-names.txt`). Names only, not which class has them. First run found `Layer.isTemplate`, which doesn't exist (quirk C49) |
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

**Built the same day** as `path_ops` `simplify`, `blend`, `flatten` (quirk C48; spots and overprint checked on the plates).

With nothing selected the action does nothing and reports nothing, so a tool has to check the selection itself. Not
checked: Windows, Illustrator 30 and 31.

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
- `applyEffect` (confirmed missing by the spike) was not found in its script sources, so `effects` and `path_ops` that use live effects probably need its own commands.
- Its `script.check` lists what a script needs without running it: the first step is to run it on our runtime source.

### Spike result (2026-12-23): not yet

`vectorcraft-cli` 0.27.0 headless (macOS 27.2.1, Node 22.23), our runtime `0143d63b85` behind a throwaway bridge
(our NDJSON protocol → its MCP `script.run`, replies through `$.writeln`), one create → edit → preflight → export job of 37 calls.

- **Works:** `script.check` finds no problems; the whole runtime loads in 3 ms and stays in a named engine between
  runs; a call takes 4–10 ms. Unchanged, 12 of 37 calls passed (3 of the 25 failures were wrong arguments in the job).
- **Blocks everything:** `PageItem.uuid` "is not available yet" and can't be defined from a script. Most tools
  return or take uuids. With it faked (new number per call, so not usable for real) and document bleed skipped, 27 of 37 passed.
- **Blocks print and restyling:** a global or spot swatch can't be created our way (`Spot` "stays a spot color; edit
  it through its Swatch"), `ParagraphStyle.characterAttributes` and `DocumentPreset.documentBleedLink` are missing,
  no `Live Pathfinder Add` menu command, no `applyEffect`.
- **Blocks every output:** in the headless server scripts may not write files (`Script file access denied`), also
  from a script file and with automation folders given, so `preview`, `export` and `documents save` would have to go
  through its own commands. The open window's permission dialog was not tried.

So most tools do not work unchanged. Look again when a release has `PageItem.uuid`; the other gaps can be worked
around one by one, that one can't.

Risks: alpha software that changes daily; print output (PDF/X, overprint, spots) must be measured, not assumed.
Headless Linux runs would be a gain Illustrator can't give (tests, pipelines).

## Not taking

- **Hundreds of tools**: against our tool-list budget; actions on existing tools and `run_script` cover it.
- **Falling back to another app on its own** (adobe-mcp sends calls to VectorCraft when Illustrator is closed): a job must not land in a different app without the user choosing it.
- **An allowed-folders setting**: `run_script` can reach any file, so it would promise safety it doesn't give.
- **Tests as a Claude Code Stop hook**: CI and the live release gate already do this.
