# Proposal

## Why

A repo's report page opens with a row of buttons and the raw XML files, so a
visitor meets XML before any report. Ryan approved the new page on 2026-12-17
(issue #374): the HTML reports first, the raw files last.

## What Changes

- `/reports/<repo>/` shows the language and a CI pill, then Tests,
  Coverage and Lighthouse cards, each only where the repo publishes it.
- The Tests card gives the total, the outcome and the time, and "Open test
  report" only where the catalogue links a test report page ending in `.html` (a folder
  only lists JUnit files, so it does not count).
- The Coverage card gives the percent and bar, names the tool that wrote the
  report and opens it.
- A "Raw files" list comes last: every JUnit, Cobertura and LCOV file with
  one line on its format, a link to the format's project, View and Download.
- The language and the coverage tool come from the catalogue (`language` and
  `reports.coverageTool`), not a second file. The test report URL is the
  catalogue's `reports.tests` link, not a rewritten string.
- `tests.json` also holds each repo's run time in seconds.

## Capabilities

### New Capabilities

- `repo-report-overview`: the `/reports/<repo>/` page.

## Impact

`src/pages/reports/[repo]/index.astro`, `src/lib/repoReportPage.ts`,
`src/lib/reportsIndex.ts`, the catalogue schemas and data, and
`scripts/tests-repos.ts`.
