## Why

The data holds each repo's licence, and the Licence filter uses it, but a row
doesn't show it. A visitor has to apply the filter to learn it. Issue #398.

## What changes

- Each row prints its licence as plain text after the kind label, in the same
  quiet style. `Unlicensed` reads "No licence".
- The README's licence badge is left out of the badge strip, so the licence
  isn't shown twice. The data is unchanged.
- On a narrow card the licence wraps under the name and never moves the fixed
  columns.

## Impact

`src/components/RepoRow.astro`, `src/components/RepoBadges.astro`,
`src/lib/repoDirectory.ts`, the directory e2e tests and the README.
