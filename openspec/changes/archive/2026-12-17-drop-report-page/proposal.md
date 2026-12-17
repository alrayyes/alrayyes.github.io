## Why

The page at `/reports/<repo>/` only links onward: every card on it leads to a report that
the front page row could link to itself. Closes #395. Agreed with audit-agent
from its mockup of 2026-12-17.

## What changes

- After CI, a new Tests column holds a pill with the passing count or "N failed",
  linking straight to the runner's HTML report or the per-suite page.
- The coverage bar links to the HTML coverage report only.
- Raw files list under the row, in a closed `<details>` element.
- The Reports button goes. `/reports/<repo>/` redirects to the repo's row.
- Each row has an id, `repo-<name>`.

## Impact

`src/lib/repoDirectory.ts`, `RepoRow`, `RepoColumnHeader`, `repoColumns.ts`,
`src/pages/reports/[repo]/index.astro`, the tests and the README.
