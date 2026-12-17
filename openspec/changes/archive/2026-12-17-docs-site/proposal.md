## Why

"Docs" on the front page opens a README on GitHub for most repos. Ryan wants
generated HTML docs with one search. Closes #402; supersedes #378 and #379.
Agreed with audit-agent from its mockup of 2026-12-17.

## What changes

- A Starlight site at `/docs/`, built in this repo, with one sidebar group per
  repo and built-in Pagefind search.
- A pull script reads each public catalogue repo's `README.md` and `docs/*.md`
  into `src/content/docs/docs/<repo>/`. The result is committed as a seed.
- The front page's Docs button opens `/docs/<repo>/` when pages exist, else the
  SDK's API reference, else there is no button.

## Impact

`scripts/docs-pull.ts`, `src/lib/docsPages.ts`, `astro.config.mjs`,
`src/content/docs/`, `src/lib/repoDirectory.ts`, the data files' README links,
`ci.yml`, the tests and the README.
