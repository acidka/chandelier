# CI and the self-hosted Mac runner

Since 2026-12-16 (production plan [R1, R2](production-plan.md#1-reliability)).

## Workflows

| Workflow | When | Where | What |
|---|---|---|---|
| `ci.yml` | every push (not `main`, not tags), pull requests, by hand | GitHub: `macos-26-intel` and `windows-latest` | typecheck, build, ES3 lint, unit tests (with `compat`: this build against the last release's panel and server, R4), Codex-bridge test |
| `ci-rerun.yml` | after a `ci` run that did not pass | `ubuntu-latest` | starts a job again that never got a machine |
| `live.yml` | each release tag (called by `release.yml`), by hand (Actions → live → Run workflow, once the file is on `main`), a tag `live-*` on any commit (`git tag live-x <sha> && git push origin live-x`, delete it after) | the self-hosted Mac only | `test/live-versions.mjs`: `npm run test:live` through the OS bridge on each Illustrator version that is open (R3), the typical job budget (`scripts/job-budget.mjs --check`: tokens and time against `bench/job-budget.json`, O4), then `test:live` through the panel when it is open |
| `release.yml` | a tag `vX.Y.Z` | `ubuntu-latest` (gate), the Mac (live; then checks, tests, the `.mcpb`), `ubuntu-latest` (publish the Mac's `dist/` and `.mcpb` as built and tested: npm provenance needs a GitHub-hosted runner, and its global npm and `~/.npmrc` token would change the Mac) | publishes only when `ci` passed on the tagged commit **and** the live suite passed |
| `github-packages.yml` | a GitHub release made by hand | GitHub | GitHub Packages (the fallback release path) |

Why `ci` runs on GitHub's Intel Macs (since 2026-12-23):

- **GitHub is short of arm64 Macs.** Jobs wait 15 minutes, then are cancelled: "The job was not acquired by Runner of type
  hosted … capacity constraints" ([runner-images#15291](https://github.com/actions/runner-images/issues/15291), confirmed
  by a maintainer 2026-11-20, no date for a fix; Intel "occasionally"). The wait can't be made longer. `macos-26-intel`
  rather than `macos-15-intel`: macOS 15 images retire on 2027-11-29.
- **`ci-rerun.yml`** re-runs a job that got no machine, up to 3 times. A failed test and a run replaced by a newer push
  are left alone. It works from the default branch, so a change to it takes effect when a release moves `main`.
- **Not the owner's Mac:** GitHub advises against self-hosted runners on public repositories
  ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)), and a work machine is often busy. From
  2026-12-16 to 2026-12-23 pushes ran there; with a Windows VM and other suites beside them (load average 84 on 8 cores)
  tests ran past their limits.

The Mac keeps what GitHub can't do: the live suite (Illustrator) and the release build. Suspend the VM before a release:
with it the Mac swaps. The unit tests have one limit of 60 s, meant only to catch hangs (`vitest.config.ts`; don't give a
test a shorter one; `ci.yml` and `release.yml` stretch it ×4 with `CHANDELIER_TEST_SLOW`), and the speed tests measure CPU
time, not the clock.

## Quiet output

Agents read these logs, so tests print only what did not pass (2026-12-31): failures with their console output, skips,
refusals and notes, then one summary per suite. Everything: `npx vitest run --reporter=verbose --silent=false`, and
`CHANDELIER_TEST_VERBOSE=1` for the live suites (`test/quiet.mjs`; `SHOW=1` does it too).

## Safety

The repository is public, and a self-hosted runner runs whatever a workflow tells it to, as the owner's user.
So:

- **Pushes and pull requests never run on the Mac.** `ci.yml` uses GitHub's machines only; `live.yml` and
  `release.yml` run on tags or by hand and have no `pull_request` trigger. Only people with write access can push branches and tags.
- Workflows of outside contributors wait for approval (repository setting *Fork pull request workflows*:
  "Require approval for all external contributors", set 2026-12-16).
- The live suites follow the test rules in [AGENTS.md](../AGENTS.md): they work only in documents they create, close
  them without saving, and abort when another document comes to the front. Nothing launches Illustrator: when it is
  not running the live job fails with "open it and re-run".
- **No GitHub cache from the Mac.** `actions/setup-node` with `cache: npm` saves the npm cache folder, which on the Mac
  is the owner's whole `~/.npm` (2 GB), as a repository cache that any workflow, pull requests included, can restore.
  The self-hosted jobs (`release.yml`, `live.yml`) run without it; `npm ci` there
  still uses the local `~/.npm`, so it is fast anyway.
- Side effects on the Mac: the suites' scratch files (temp folders) show up in Illustrator's Home → Recent list, and
  the runner shares the owner's `~/.npm` and `~/.chandelier` (keyed-call log, font index, the daily npm version check). Nothing else is written.
- One live run at a time (`concurrency: live-illustrator`).
- The runner's name in public logs is `chandelier-mac` (no machine or user name).

## Set up the runner (once, on the Mac)

```sh
v=2.339.1   # newest: gh api repos/actions/runner/releases/latest -q .tag_name
mkdir -p ~/actions-runner && cd ~/actions-runner
curl -sfLo runner.tar.gz "https://github.com/actions/runner/releases/download/v$v/actions-runner-osx-arm64-$v.tar.gz"
tar xzf runner.tar.gz && rm runner.tar.gz
tok=$(gh api -X POST repos/acidka/chandelier/actions/runners/registration-token -q .token)
./config.sh --unattended --url https://github.com/acidka/chandelier --token "$tok" \
  --name chandelier-mac --labels chandelier,illustrator --work _work
./svc.sh install && ./svc.sh start   # a LaunchAgent: runs in the logged-in session, so it can talk to Illustrator
```

`./svc.sh status`, `./svc.sh stop`; remove with `./svc.sh uninstall` and
`./config.sh remove --token $(gh api -X POST repos/acidka/chandelier/actions/runners/remove-token -q .token)`.
Logs: `~/Library/Logs/actions.runner.acidka-chandelier.chandelier-mac/`.

The first live run asks macOS for permission to control Illustrator (Automation, for the runner's `node`): allow it
once at the Mac.

## When the Mac is off or asleep

`ci` doesn't need it. A release waits in the `live` job until the runner is back (GitHub keeps a queued job up to 24 h);
its `ci-passed` gate waits up to 70 minutes for `ci`, re-runs included. To release from another
machine, wake the Mac and open Illustrator first; re-run a failed gate with `gh run rerun <id> --failed`.
