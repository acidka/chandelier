# Contributing to Chandelier

Thanks for helping. Bug reports from real jobs (issues #2, #3, #5) and pull requests (#1, #4) have shaped most
releases. This page is the short version of [AGENTS.md](AGENTS.md), which holds every rule (it is written for
coding agents, and people follow the same rules).

## Report a bug

Open a [bug report](https://github.com/acidka/chandelier/issues/new?template=bug.yml) and paste the output of

```sh
npx -y chandelier-mcp doctor
```

It lists Node, Illustrator, the panel and the versions in one report (no document contents). Add the tool call, the
reply or error, and what you expected. Don't attach client files: describe the document or make a small sample.

Security problems: privately, as [SECURITY.md](SECURITY.md) says.

## Build and test

Node ≥ 22.15. No Illustrator needed for the first five:

```sh
npm ci
npm run typecheck
npm run build        # tsc + copies the bridges and the runtime into dist/
npm run lint:jsx     # the runtime and the recipes are ES3 (ExtendScript); misspelled property names
npm test             # unit tests
npm run test:codex-bridge
npm run test:live    # needs a running Illustrator; works only in a document it creates (CHANDELIER_TEST_VERBOSE=1: print passed checks too)
```

`AGENTS.md` lists the other live suites by area (print checks, trapping, the panel, Windows). CI runs the unit tests
on macOS and Windows for every push and pull request; the live suite runs before each release on the maintainer's Mac
([docs/ci.md](docs/ci.md)).

## Rules that reviews check

- **ES3 in the runtime** (`src/runtime/*.jsx`, `src/recipes/*.jsx`): `var` only, no arrow functions, `let`/`const`,
  template strings, `JSON`, `Array#map/forEach/indexOf`, `Object.keys`, `String#trim`; ASCII only.
- **Never read `ParagraphStyle.characterAttributes`**: it crashes Illustrator.
- **Tests touch only documents they create**, and close them without saving.
- **Coordinates**: artboard top-left origin, y down, session units.
- **Docs in the same pull request**: a changed tool updates the API reference (`docs/api/params.json`, then
  `node scripts/api-docs.mjs`; unit test `api-docs`), the roadmap item, a row at the end of the development log in
  `CHANGELOG.md`, and the README, features and panel pages with their eight translations when what they say changes.
  What to update for which change: [docs/updating-docs.md](docs/updating-docs.md); check with `npm run test:docs`.
- **Budgets**: the tool list agents read on every request and the reply sizes are unit tests; a new option often
  needs a shorter description elsewhere.
- **Breaking changes** (a renamed parameter, a reply field's type, a new refusal) are marked "⚠ Breaking:" in the
  release row.

## Pull requests

Branch from `develop` and open the pull request against `develop` (`main` only moves to released versions). One
change per pull request; the template has the checklist. Maintainers release; contributors are credited in the
CHANGELOG and the README.

## Contributors

[ChiayenGu](https://github.com/ChiayenGu): the panel redesign, sessions, image attachments, CJK input, light/dark skin,
Simplified Chinese and the Codex bridge ([#1](https://github.com/acidka/chandelier/pull/1)); keeping the panel out of
canvas drags and the color picker, the assistant choice in Status and Windows IME focus
([#4](https://github.com/acidka/chandelier/pull/4)).

[cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss): testing on Illustrator 31 and running Chandelier in a production
pipeline; their reports, measurements and ideas led to the panel starter
([#2](https://github.com/acidka/chandelier/issues/2)), the panel bridge guide
([#3](https://github.com/acidka/chandelier/issues/3)), command receipts, `expect_doc` and the production plan for 0.9.0
([#5](https://github.com/acidka/chandelier/issues/5)).
