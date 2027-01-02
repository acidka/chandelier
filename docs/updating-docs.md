# Updating the docs: instructions for AI agents

Keeping the docs current is priority 1 in [AGENTS.md](../AGENTS.md): a change whose docs are out of date is not done.
This page says **what to update for which change**, in what order, and how to prove nothing was missed. People can
follow it too.

## The routine

1. **Before you edit,** write down what changed for a reader: a name, number, default, behaviour, limit, file or command.
2. **Find your rows** in [What to update](#what-to-update-for-which-change). A change often matches several.
3. **Search for the old wording**, not only for the files in the table:

   ```sh
   git grep -nF 'old name or number' -- '*.md' src/server.ts plugin docs/api/params.json   # once per old term
   git grep -niE 'not (yet )?(released|run|tested)|unreleased|🔄|⏳' -- '*.md' ':!CHANGELOG.md'  # did this change settle one?
   ```

   Numbers are written differently per language: `99.17 %` in English is `99,17 %` in uk, es, pt-BR, de and fr. Search both.
4. **Edit the source, then generate.** Never edit `docs/api/<tool>.md` or the tool table in `docs/api/README.md` by hand.
5. **Translate in the same change** ([Translations](#translations)).
6. **Log it:** one row at the **end** of the development log in `CHANGELOG.md`.
7. **Prove it:** `npm run build && npm run test:docs`, then read your own diff once as someone who knows nothing about it.
8. **Results that come later** (a live run, a release, the owner's verdict) are a docs change of their own: update as
   soon as you know.

## What to update for which change

| You changed | Update |
|---|---|
| **A tool**: parameter, type, default, range, description, reply, error | `docs/api/params.json` → `node scripts/api-docs.mjs`; examples with `node scripts/api-examples.mjs` (Illustrator running); [contract.json](api/contract.json) with `node scripts/contract.mjs --write` after an addition; the tool's row in [plan § 6](plan.md#6-tool-catalogue); [agent-guide.md](agent-guide.md); the skill (`plugin/skills/illustrator/`) when an agent should use it differently |
| **A new or removed tool** | The row above, and: the count ("36 tools") and group table in [features.md](features.md#tools) and its translations, the count in the READMEs, `docs/README.md`, `plugin/README.md` |
| **A feature a user would notice** | [features.md](features.md) and its 8 translations; the grid in the README only if it belongs among the eight main points; "What you can ask" when there is a new kind of request |
| **How agents should work** (build loop, conventions) | `INSTRUCTIONS` in `src/server.ts`, `SKILL.md`, [agent-guide.md](agent-guide.md), the conventions in [api/README.md](api/README.md#conventions) |
| **Installing, a requirement, an environment variable, a CLI command** | [setup.md](setup.md); [api/README.md § Environment](api/README.md#environment); Quick start in the 9 READMEs when its steps change; `plugin/README.md`; `server.json` for variables a registry should show; [contract.md](contract.md) when it is a promise |
| **The panel** (what it does or how it looks) | [panel.md](panel.md) and its translations; [panel-plan.md](panel-plan.md); [panel-bridge.md](panel-bridge.md) when `events` changes; new pictures: `node docs/assets/readme/source/panel-shots.mjs` |
| **Transport, reply envelope, error code** | [api/README.md](api/README.md), [contract.md](contract.md), [SECURITY.md](../SECURITY.md) when who can reach what changes |
| **A measurement** | [benchmarks.md](research/benchmarks.md) first, with date and environment. Then every copy of the number: [features.md](features.md#why) and translations, the intro and chart of the READMEs, [setup.md](setup.md#settings), [roadmap.md](roadmap.md). The chart is drawn by `docs/assets/readme/source/readme-art.jsx` |
| **Tool-list or reply size** | `node scripts/schema-size.mjs`, and again with `CHANDELIER_TOOLS=lean` → [benchmarks](research/benchmarks.md#tool-list-size), [setup.md](setup.md#settings), [agent-guide.md](agent-guide.md), "Constraints" in [roadmap.md](roadmap.md#constraints), [production-plan.md](production-plan.md) |
| **A bug fixed or found** | [bugs.md](bugs.md): the row moves to "Fixed", and "Last updated". An Illustrator fault goes to [illustrator-quirks.md](research/illustrator-quirks.md) |
| **A roadmap item done, added or dropped** | [roadmap.md](roadmap.md), and [production-plan.md](production-plan.md) when it is listed there |
| **A design decision** | A D-entry with pros and cons in [plan.md](plan.md#5-architecture-decisions-pros-and-cons) |
| **Tests, scripts, CI** | Commands in [AGENTS.md](../AGENTS.md), [CONTRIBUTING.md](../CONTRIBUTING.md), [ci.md](ci.md) |
| **A new doc** | A row in [docs/README.md](README.md) |

### A release

On top of the rows above (the release order itself is in [AGENTS.md](../AGENTS.md#rules)):

- a row in the releases table of `CHANGELOG.md`, ending with "⚠ Breaking: …" when it breaks something;
- version and date in the Status line of the 9 READMEs, in `docs/README.md`, [roadmap.md](roadmap.md), [plan § 6](plan.md#6-tool-catalogue) and
  [production-plan.md](production-plan.md); a row in the roadmap's "Done" table for a milestone;
- what is new goes into the **CHANGELOG only**. The READMEs state the version and link there, so nine files don't each
  carry a "new in" paragraph that goes stale.

## Translations

English is the source. Eight languages follow it: `uk`, `zh-CN`, `ja`, `ko`, `es`, `pt-BR`, `de`, `fr`.

| English | Translation |
|---|---|
| `README.md` | `README.<lang>.md` |
| `docs/features.md` | `docs/i18n/<lang>/features.md` |
| `docs/panel.md` | `docs/i18n/<lang>/panel.md` (its set-up steps stay in English and are linked) |
| everything else | English only; translated pages link to it and say so |

- Same sections, same order, same number of bullets and the same pictures; only the text differs.
- Keep code, tool names, menu paths of other apps, file names and links as they are. Translate the `alt` text.
- Section ids are English (`<a id="quick-start"></a>` above the translated heading), so links work in every language.
- Use the words Illustrator uses in that language, and the number format of the file you are in (`99,17 %`, `1 000`).
- Call the panel's tabs and buttons what the panel calls them in that language (`src/cep/panel-i18n.js`).

## Keep the README short

It is the project's face, one scroll per idea: what it is, the demo, eight points, the chart, install, example requests,
the panel, links. Details go to a page in `docs/` and get a link. If a change makes the README longer, ask first whether
the text belongs in `features.md`, `setup.md` or `panel.md`.

## What stays as it was

Dated rows are history: log and release rows in `CHANGELOG.md`, runs in `benchmarks.md`, "Fixed" bugs, research pages
written on a date. Don't rewrite them to match today. When such a page also has a **status line** at the top or an open
mark (🔄 ⏳) on something since finished, update that line and leave the rest.

Never in the docs: client names, texts or images; the owner's personal data.

## What the tests catch, and what they don't

`npm run test:docs` (after `npm run build`) fails on:

- a broken link or anchor in any `*.md`; a page missing from `docs/README.md`;
- a current-state page without the current version; a tool count that isn't the real one;
- a `CHANDELIER_*` variable in the code that [api/README.md](api/README.md#environment) doesn't explain; a live suite missing from `AGENTS.md`;
- a translation with another version, other pictures, or a different number of bullets or tools;
- an API page, contract snapshot or manifest that doesn't match the code.

It can't see wrong prose, an old number, a feature nobody described, a translation that says something else, or a picture
of an old panel. Steps 2, 3 and 7 of the routine are for those.

## Before you say "done"

- [ ] Every row of the table that matches the change is handled
- [ ] `git grep` for each old term finds only dated history
- [ ] Translations changed together with the English page
- [ ] `CHANGELOG.md` has the log row, at the end
- [ ] `npm run test:docs` passes
- [ ] The report to the owner names what was *not* checked (a language, a live run, a platform)
