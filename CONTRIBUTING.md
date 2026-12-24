# Contributing

This file is for whoever changes this codebase. The [README](README.md) is
for whoever runs it.

## Getting set up

- **[bun](https://bun.sh) 1.3 or newer.** Runtime, test runner, package
  manager for the linter, and the [lefthook](https://lefthook.dev) that
  runs the git hooks.
- **[Docker](https://docs.docker.com/get-docker/).** Every commit and push
  scans for secrets with [`gitleaks`](https://gitleaks.io), so both fail without
  it. A commit scans what's staged, whatever the diff settings say about a
  file. A push scans the commits it sends that its
  remote doesn't have, and the message of each annotated tag and any file or tree
  a tag points at directly, a tree's file names included. CI reads commits only.
  `scripts/gitleaks.sh` runs the image pinned in `docker/gitleaks/Dockerfile`,
  as CI does. The hooks run both prose checkers in containers too.
  [Vale](https://vale.sh) runs from
  [an image](https://github.com/alrayyes/vale) that carries both style packages,
  pinned in `docker/vale/Dockerfile`. `ltex-cli-plus` runs from the image
  pinned in `docker/ltex/Dockerfile`, or straight from your `PATH` if you have
  it. Dependabot watches all three pins.

One command installs the linter, the git hooks, and their dependencies:

```sh
bun install
```

An uninstalled hook silently does nothing, which is worse than not having
one, so the `prepare` script runs `lefthook install` for you.

The hooks run lint, types and unit tests. CI runs the browser suite, so run
`bun run test:e2e` yourself when you want its answer before pushing.

## Everyday commands

See [README.md](README.md#everyday-commands).

## Tests

Three layers, each there because the others can't cover it:

- **Unit** (`bun run test:unit`): `bun test` over the `*.test.ts` files
  beside the code in `src/` and `scripts/`. They pin each branch and edge
  case of the logic, such as the licence splitter and the theme preference,
  in milliseconds and without a browser.
- **End to end** (`bun run test:e2e`): Playwright against the built site,
  one journey per page with an axe scan inside it. They check what a
  visitor sees and does, which the unit layer can't.
- **Storybook smoke** (`bun run test:storybook`): builds the
  [component catalogue](docs/storybook.md) and checks it lists a story. It
  builds, so it stays out of the unit layer.

Logic goes in `src/lib` with a unit test beside it. A behaviour a visitor
can see gets a Playwright journey. `bun run test` runs the unit and end to end
layers, not the Storybook smoke.
CI uploads the unit layer's line coverage (`bun run test:coverage`) to
Codecov. It's there to look at, not a gate: `codecov.yml` turns off the
status checks and the pull request comment.

CI also uploads the unit and Playwright JUnit results, which Codecov uses for
failure and flake history, and the build's bundle size, through
`@codecov/astro-plugin` in `astro.config.mjs`. The plugin needs
`CODECOV_TOKEN`, which only CI has: without it, a local build runs the plugin
dry and uploads nothing.

## What CI runs

A `changes` job in `ci.yml` works out which files a pull request touches
(`scripts/changed-groups.sh`), and `lint`, `audit`, `security`, `test`,
`lighthouse`, `storybook` and `prose` run only when something they read
changed. A docs-only pull request
skips `test`, for example. GitHub counts a job skipped this way as passing,
so every required check still reports. `commits`, the secret scan, and the
title check always run. Touching `ci.yml` itself runs everything.

Every job that waits for `changes` could be skipped by its failure, and
GitHub counts a skipped required check as a success. So when `changes` doesn't
succeed, those jobs run and fail.

`audit` fails a pull request only on advisories the change adds over its base,
so a newly published advisory doesn't turn unrelated pull requests red. A
scheduled or manual run has no base to compare with, so it skips the gate and
leaves the advisories to the scan. Every
advisory already in `bun.lock` on `main` is tracked in the one open
`Dependency advisories` ticket, which `advisory-scan.yml` creates, updates and
closes (daily, on a push that changes `package.json` or `bun.lock`, or by hand
from the Actions tab). No pipeline ignores an advisory, and there is no audit
hook in `pre-push`. To audit by hand, run `bun audit`.

When a job starts reading a new kind of file, add it to the script and a
case to `scripts/changed-groups.test.ts`. The pre-push globs in
`lefthook.yml` mirror the same groups.

## Dead code

[Knip](https://knip.dev) runs twice. `bun run knip` fails on an unused file,
export or dependency, in the pre-push hook and in CI. `bun run knip:production`
leaves the tests out, so it also lists code that only a test reaches. It runs
in CI only and never fails on a finding. Read a finding before you delete
anything: an export a test imports may still be used inside its own file.

The findings that were there when the check arrived are listed in
`.knip-suppressions.production.json`. Don't add to it. In `knip.json`, a
trailing `!` marks what counts as production, and `entry` names the scripts CI
runs.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/), enforced by
commitlint at commit time and again in CI against every commit on a pull
request. The pull request's own title matters too: a squash merge defaults
the merged commit's message to the PR title, and release-please reads that
landed message to decide the next version — `pr-title.yml` checks it the
same way commitlint checks a commit.

Merge pull requests with **squash merge** only. A merge commit puts two
commits with the same message on `main`, the branch commit, and the merge
commit, and the changelog and release notes then list the change twice.

## Adding an API or SDK

Edit `src/data/apis.json` — one entry per API, with a `sdks` array per
language. Give each entry its `license` and the `badges` from the top of the
repo's README, in README order (the README describes the shape). A docs link
only belongs there once it's confirmed to actually resolve. The file is
validated against `src/data/apis.schema.json` by `bun run test`, and editors
that read `$schema` check it as you type.

## Releases

Only changes to the shipped site cut a release: `src/`, `public/` and the
build settings. Commits that change only `docs/`, `tests/`, `openspec/`,
`.claude/`, `.github/`, `scripts/` or the top-level Markdown files are
excluded in `release-please-config.json` (`exclude-paths`), so they never
open a release pull request, whatever their commit type.
