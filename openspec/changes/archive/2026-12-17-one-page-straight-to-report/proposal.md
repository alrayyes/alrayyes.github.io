## Why

A table of one row only links onward. For a repo with a single audited
page, the Lighthouse pill should open that page's report. Part of #395; the
rest of it waits on the report-page mockup.

## What changes

- The pill links to the page's HTML report when the repo has exactly one
  audited page, and to `/reports/<repo>/lighthouse/` otherwise.

## Impact

`src/lib/repoDirectory.ts`, `src/pages/index.astro`, the directory tests and
the README.
