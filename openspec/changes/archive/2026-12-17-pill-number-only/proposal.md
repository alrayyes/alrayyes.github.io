## Why

The Lighthouse pill printed its category next to the score. It spilled out of
its fixed column onto the coverage figure, and for a repo with a newer
category, such as `agentic-browsing`, it printed the raw key. When every score
was 100 the "lowest" still named a category. Issue #397.

## What changes

- The pill shows the Lighthouse icon and the lowest score, as a number only.
- "Lowest" counts the four standard categories and ignores any other.
- The category is in the pill's title and accessible name, and only when the
  lowest score is under 100.

## Impact

`src/components/RepoRow.astro`, `src/lib/repoDirectory.ts`, the directory
e2e tests and the README.
