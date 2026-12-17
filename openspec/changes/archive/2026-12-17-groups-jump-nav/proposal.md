# Proposal

## Why

The front page lists about 300 links. A visitor has to scroll past every group
to reach the one they want, and the intro and the Lighthouse tile add text
before the list starts. Ryan approved the screens on 2026-12-17 (issue #376).

## What Changes

- A "Groups" nav under the stats strip has one link per group, to the group's
  heading. The id of a heading comes from one function in `src/lib`.
- A group whose rows are all filtered out hides its link.
- The intro is one sentence.
- The Lighthouse site-average tile is removed. This site's own row shows the
  same scores.

## Capabilities

### Modified Capabilities

- `repo-directory-overview`: adds the nav, shortens the intro, drops the tile.

## Impact

`src/pages/index.astro`, `src/components/RepoGroupCard.astro`,
`src/lib/repoDirectory.ts`, `tests/directory.spec.ts` and the README.
