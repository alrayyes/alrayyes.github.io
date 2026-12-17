# Proposal

## Why

The Lighthouse page is a long stack of cards, one per audited page, so a
visitor has to scroll through every one to find the page that needs work.
Ryan approved a table on 2026-12-17 (issue #375): one row per page, with
the lowest score first.

## What Changes

- A repo whose scores are in `lighthouse-pages.json` gets a table: one row per
  page, one column per category any page has scores for, the lowest page first.
  The first row is the average. Each page path links to its HTML report.
- A score is a whole number with its band in words for screen readers, and a
  missing score is an empty cell.
- The JSON reports move into a collapsed "Raw files" list that links the
  Lighthouse viewer.
- A repo with no stored scores keeps the live directory read it has today.
- `scripts/lighthouse-pages.ts` also records each page's JSON file name.

## Capabilities

### Modified Capabilities

- `lighthouse-report-page`: replaces the per-page tiles with the table.

## Impact

`src/pages/reports/[repo]/lighthouse.astro`, `src/lib/lighthouseTable.ts`,
`scripts/lighthouse-pages.ts` and `tests/repo-reports.spec.ts`.
