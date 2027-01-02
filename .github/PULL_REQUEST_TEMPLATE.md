<!-- Against `develop`. See CONTRIBUTING.md. -->

## What and why


## Checklist

- [ ] `npm run typecheck`, `npm run lint:jsx`, `npm test` pass
- [ ] Live suite run if Illustrator behaviour changed (which one, Illustrator version, OS):
- [ ] Docs in this PR: roadmap item, a row at the end of the development log in `CHANGELOG.md`
- [ ] A tool changed → `docs/api/params.json` + `node scripts/api-docs.mjs` (examples: `node scripts/api-examples.mjs`)
- [ ] README, `docs/features.md` or `docs/panel.md` changed → the eight translations too
- [ ] `npm run test:docs` passes ([what to update for which change](../docs/updating-docs.md))
- [ ] Breaking for callers (renamed/removed parameter, reply field type, new refusal)? Say so here
- [ ] No client files, names or images
