# Proposal

## Why

Each repo row is a free-flowing list of links, so a reader can't scan one column
of CI results, coverage or Lighthouse scores down the page. Ryan approved the
front-page screens on 2026-12-17 (issue #373): every card full width, with fixed
columns on the right.

## What Changes

- From a card width of 48rem a row has a fixed column each for the CI pill, the
  coverage bar with its percent, the lowest Lighthouse score with its category,
  a Docs button and a Reports button. A column header sits above, hidden from
  screen readers.
- Below 48rem the columns become labelled pills and nothing scrolls sideways.
- The left side keeps the name, kind, OpenAPI spec and component catalogue as
  text links, then the badges.
- The front page is `max-w-5xl` wide. Every card is full width, so the
  two-to-a-row product grid and the Scaffolds grid go.

## Capabilities

### Modified Capabilities

- `repo-directory-grouping`: removes "Product cards sit two to a row" and
  "Scaffolds grid".
- `repo-directory-overview`: adds the fixed columns.

## Impact

- `RepoRow.astro`, `RepoGroupCard.astro`, `Layout.astro`, `index.astro`,
  `repoDirectory.ts` (`coveragePercent`, `lowestScore`) and the e2e tests.
