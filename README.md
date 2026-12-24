# alrayyes.github.io

[![CI](https://github.com/alrayyes/alrayyes.github.io/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alrayyes/alrayyes.github.io/actions/workflows/ci.yml)
[![Codecov](https://codecov.io/gh/alrayyes/alrayyes.github.io/graph/badge.svg)](https://codecov.io/gh/alrayyes/alrayyes.github.io)
[![release](https://img.shields.io/github/v/release/alrayyes/alrayyes.github.io?sort=semver)](https://github.com/alrayyes/alrayyes.github.io/releases/latest)
[![licence](https://img.shields.io/badge/licence-GPL--3.0--or--later-blue.svg)](LICENSE)

A directory of my active public repos, deployed at
[apis.ryankes.eu](https://apis.ryankes.eu). Archived repos and forks aren't
listed. The front page lists every one with a filter, grouped into cards: each
API with its SDK repos under it, then the groups declared in
`src/data/repos.json`, then everything else. Every card is full width, and a
strip of counts (repos, APIs, SDK repos and CI passing) sits above the filter,
with links to each card, in a Groups nav, under it. Pressing `/` focuses the
filter, and Reset clears it. Each row shows the badges from the repo's own
README, and the filter narrows by name, kind, licence, and CI: whether the
latest run passed or failed. A row is the repo's name and its kind label, then
the OpenAPI spec and component catalogue as text links where it has them, then
its badges in their own colours, without the CI, coverage and licence ones.
The licence is plain text after the kind ("No licence" for `Unlicensed`). From
a card width of 48rem the right side is five fixed columns: a CI pill, a Tests
pill (the passing count, or "N failed"; it opens the runner's HTML report, or
else the per-suite page for a repo with several JUnit files or its test results
folder for one), a coverage bar with its percent (it opens the HTML coverage
report), the lowest Lighthouse score as a number (the category is in its title
and accessible name when under 100; it opens `/reports/<repo>/lighthouse/`, or
the report itself for a repo with one audited page) and a Docs button. A repo
with no value leaves its column empty. Under the badges, a closed "Raw files"
list holds each XML or LCOV file with a download link and a line on its format.
Each row has the id `repo-<name>`. Below 48rem they become labelled pills. Each
SDK is its own row. The Docs button opens the repo's generated pages at
`/docs/<repo>/` (see Project docs), and a repo with none has no Docs button. A
repo whose `docs` field in `src/data/repos.json` names its own guide keeps that
link when it has no generated pages.

The APIs and the SDK repos are in `src/data/apis.json`, validated by
`src/data/apis.schema.json`. Adding a new API or SDK is a plain data-file edit,
not a template change.

Every entry, whether API, SDK or other repo, also carries `badges` and
`license`. `badges` is the row of badge images from the top of the repo's
README, in README order: each has a `kind` (`ci`, `coverage`, `release`,
`license`, `deployment` or `other`), a `label` used as the image's alt text, the
`image` URL and the `href` it links to. Any GitHub Actions workflow badge is
`ci`, which is how the CI status knows which workflows to look up (see CI status
below). `license` is the SPDX id, or `Unlicensed`, and the licence filter lists
each value found in the data. Copy both from the README when you add an entry,
and leave `badges` empty when the README has none. Skip a badge that only links
to the address in `site`, since the row already has a "Live site" link.

An API or SDK entry can also carry `reports`: links to the Lighthouse,
test-result and coverage reports (`lighthouse`, `tests`, `coverage`,
`coverageXml`) that its repo publishes at
`apis.ryankes.eu/<repo>/reports/` (this repo, being the user site, has no
prefix: see Reports below). Add a key only once its URL returns 200. The
optional `reports.coverageTool` (`go`, `coverage.py`, `phpunit` or `genhtml`)
and a repo's `language` are kept in the data; no page shows them now.

A repo that isn't an API, such as a scaffold, a Docker image or an action, goes
in `src/data/repos.json`, validated by `src/data/repos.schema.json`, in the same
`reports` shape. Leave `reports` empty when the repo publishes none: it still
gets a row with its badges and licence, but no report page. Give an entry a
`site` (its `https` address) when the project has a public site or demo, and its
row gets a "Live site" link. This site has an
entry there too, with empty `reports`, so its row gets badges and a licence like
any other; its report links come from the build. The list and its sort, filters
and kind chips are built from both files by `src/lib/repoDirectory.ts`.

The same file decides the grouping. Its top-level `groups` array declares each
group (`id`, `title`, `type` of `product` or `scaffolds`, and an optional
`description`), in display order, and a repo joins one with `"group": "<id>"`.
A group of type `api` adds repos to an API's card: the API in `src/data/apis.json`
names it with its own `group`, and the repos name it in `repos.json`. A repo with
no `group` lands under Everything else. A `group` that names an
undeclared id, or a group with no members, fails `bun run test:unit`.

## Requirements

- **[bun](https://bun.sh) 1.3 or newer.** It's the package manager, the
  runner for every script below, and the [lefthook](https://lefthook.dev)
  that runs the git hooks.
- **[Docker](https://docs.docker.com/get-docker/).** The secret scan and the
  prose checks, Vale and `ltex-cli-plus`, run in containers.

## Everyday commands

Every one of these is what a hook or CI runs — see `lefthook.yml` and
`.github/workflows/*.yml` for exactly which.

```sh
bun run dev
bun run build
bun run check                 # astro check, type-checks .astro and .ts together
bun run test                  # unit, then playwright
bun run test:unit             # bun test, for src/ and scripts/
bun run test:coverage         # the same, writing coverage/lcov.info for Codecov
bun run test:e2e              # playwright, against the built site

bun run lint                  # biome check ., the check-only form
bun run format                # biome check --write ., the fixer

bun run format:check          # biome format (md/yml) and prettier --check (.astro)
bun run lint:md
bun run lint:prose            # vale
bun run lint:mechanics        # ltex-cli-plus
bun run lint:tailwind         # oxlint, shadcn/lint's Tailwind rules
bun run knip                  # unused files, exports and dependencies
bun run knip:production       # code only tests reach, report only
```

## Component catalogue

The site's components have a Storybook, one story per state and colour scheme.
`bun run storybook` opens it. How it works, and why it renders the components
before Storybook sees them, is in [docs/storybook.md](docs/storybook.md). The
deploy publishes it, with forge-dashboard's, at
<https://apis.ryankes.eu/storybook/>, and each repo's row on the front page
links its own catalogue.

## Deployment

The `build` and `deploy` jobs in `.github/workflows/ci.yml` build the site
and deploy it to GitHub Pages on every push to `main`, served at the custom
domain `apis.ryankes.eu` (`public/CNAME`, with a DNS `CNAME` record pointed
at `alrayyes.github.io`). They need the `lint`, `audit`, `security`, `test`,
`lighthouse`, `reports`, `storybook` and `prose` jobs, so a red run on `main`
deploys nothing. The
Actions tab's "Run workflow" button redeploys by hand, through the same
gates, and so does a scheduled run every six hours. The reason for GitHub
Pages over Cloudflare is in
[the deployment decision record](docs/adr/0001-deploy-to-github-pages.md).
A path that doesn't exist gets this site's own `src/pages/404.astro`, which
GitHub Pages serves as `404.html`.

## Project docs

Every public repo with a README gets generated documentation at
`/docs/<repo>/`, built by [Starlight](https://starlight.astro.build) and
searchable by keyword. `/docs/` lists the repos as cards with a page
count. A repo's README is its Overview, with the title and the badge row
removed, since the page already has a title and the front page shows the
badges. Each `docs/*.md` file in the repo becomes its own page, titled by its
first heading, and relative links between them are rewritten to the
generated pages. Images are pointed at the repo on GitHub. A repo that also has
an API reference gets a link to it at the end of its Overview.

`scripts/docs-pull.ts` reads the files from GitHub for every repo in
`src/data/apis.json` and `src/data/repos.json`, and writes them to
`src/content/docs/docs/<repo>/` and an index to `src/data/docs.json`. The
conversion is in `src/lib/docsPages.ts`. A private repo is skipped. A repo whose
lookup fails keeps its previous pages, and if every lookup fails nothing is
written. The `build` job runs it before building, with the workflow's token.
Both outputs are committed as a seed, so a local build or the `test` job needs
no network. Refresh the seed with `GITHUB_TOKEN=$(gh auth token) bun
scripts/docs-pull.ts`.

The Docs button on the front page is `/docs/<repo>/` for any repo in that
index. Lighthouse audits `/docs/` and `/docs/hush-hush-cli/`, not every
generated page, since they share one template.

## CI status

The front page says whether each repo's latest CI run passed or failed, and the
CI filter can show only one or the other. The page can't read a badge image from
another origin, so `scripts/ci-status.ts` asks GitHub instead. For every repo
with a CI badge it takes the workflows the badge names, finds the newest
finished run on the badge's branch (the default branch when it names none), and
writes `src/data/ci-status.json`. A cancelled or skipped run is passed over, a
repo is failing if any of its workflows is, and a repo with no usable run shows
no status.

The `build` job runs the script just before `bun run build`, so the status is as
old as the last deploy, at most about six hours. The page says when it was read.
Nothing commits the file: the copy in git is a seed that keeps a local build and
the tests off the network, so a local `bun run dev` shows the seed's date. If a
lookup fails the repo keeps its previous status, and if all of them fail the file
is left alone. Run it by hand with `GITHUB_TOKEN=$(gh auth token) bun
scripts/ci-status.ts`; without a token GitHub allows only 60 requests an hour,
which one run uses up.

## Lighthouse average

`scripts/lighthouse-average.ts` reads the reports the pipeline just made and
writes `src/data/lighthouse-average.json`: each category's mean over this
site's audited pages. This site's own row on the front page shows those scores
as its Lighthouse pill, so the front page has no separate tile for them. The
`build` job runs the script before the build, so the numbers are one deploy
behind: they come from the reports of the run that built them. The copy in git
is a seed for local builds and the tests. With no readable report the file is
left alone. Run it by hand with
`bun scripts/lighthouse-average.ts <dir with *.report.json>`.

Each repo that publishes Lighthouse reports also keeps its own four category
scores, which the row's pill and the Lighthouse page use (the pill shows the lowest
one). `scripts/lighthouse-repos.ts` reads each
repo's reports directory, averages its pages and writes
`src/data/lighthouse-scores.json`. Where the index page links only the HTML
reports it reads the JSON beside each, and for a link to one report page in a
directory with no index it reads that page's `report.json`. The `build` job runs
it after the average above, and the copy in git is a seed. A repo whose reports
can't be read keeps its previous scores. Run it by hand with `bun
scripts/lighthouse-repos.ts`.

Line coverage comes the same way. `scripts/coverage-repos.ts` reads the
`coverage.xml` each repo's catalogue entry names, takes the `line-rate` from
Cobertura's root element and writes a whole percent per repo to
`src/data/coverage.json`, with this site's own at the root. A file with no
`line-rate` or no valid lines gives its repo no value, so nothing shows a made-up
0%. The `build` job runs it before the build, a lookup that fails keeps the
repo's previous value, and the copy in git is a seed. Run it by hand with
`bun scripts/coverage-repos.ts`.

Test totals work the same way. `scripts/tests-repos.ts` reads each repo's
`reports.testsXml`, the list of its JUnit files (hush-hush has `junit.xml`,
`web-unit.xml`, `web-component.xml` and `e2e.xml`), and sums them using the
page's rules: the root's totals, or the test cases counted when the root has
none. A repo that hasn't moved to `testsXml` yet keeps the old shape, where
`reports.tests` is one JUnit file or a folder whose index page links the
`.xml` files. The sums, the run time in seconds and the file URLs go to
`src/data/tests.json`, and each file appears under Raw files on the repo's
row. The numbers are as of the last site build. A failed lookup keeps the
repo's previous value, and the copy in git is a seed. Run it by hand with
`bun scripts/tests-repos.ts`.

Per-page Lighthouse scores come from the manifest. `scripts/lighthouse-pages.ts`
reads each repo's `manifest.json`, keeps one entry per page from its
representative run, and takes the scores from that run's report JSON. It writes
`src/data/lighthouse-pages.json`. A category with no score is left out, so no
cell is a made-up 0. A repo with no manifest has no entry and its Lighthouse
page keeps the live read. A failed lookup keeps the repo's previous rows, and
the copy in git is a seed. Run it by hand with
`bun scripts/lighthouse-pages.ts`.

## Reports

The [front page](https://apis.ryankes.eu/) lists every repo's published
reports. There is no separate overview: `/reports/` redirects there, and
`/reports/<repo>/` redirects to the repo's row.

A repo gets a page at `/reports/<repo>/lighthouse/` when it publishes
Lighthouse reports, unless the build knows it audits only one page, and one at
`/reports/<repo>/tests/` when it publishes several JUnit files and no HTML
test report of its own. Otherwise its row links the report directly.

A Lighthouse page is a table when the build holds the repo's scores
(`src/data/lighthouse-pages.json`): an average row first, then one row per
page, the lowest first, each score with a band word (Good, Needs improvement or
Poor) and a link to the page's HTML report, with the JSON files in a collapsed
Raw files list. A repo with no stored scores, and a test page, open the repo's
directory in the browser and read the file names from the index page its
pipeline wrote there (GitHub Pages can't list a directory). A test page shows
one row per test file with its tests, failures, errors, skipped and time. Where
a directory has no index page, or JavaScript is off, it shows the links the
catalogue holds; a folder of test results with no index still reads the `.xml`
files the catalogue names. It does the same when the first Lighthouse report it
would link returns 404, with a note that the list is out of date: GitHub Pages
lets a cache keep the index and manifest for ten minutes, and a deploy renames
the report files, so a list read just after one can name files that are gone.

Every deploy also publishes this repo's own test and coverage reports under
`/reports/`:

- `tests/`: the JUnit XML of the unit and end-to-end runs, and Playwright's
  HTML report.
- `coverage/`: an HTML view, `coverage.xml` (Cobertura) and
  `lcov.info`.
- `lighthouse/`: an HTML and a JSON Lighthouse report for each page,
  from `scripts/lighthouse.sh` (`bun run lighthouse` runs it locally).

The `test` job writes the test and coverage reports, a `lighthouse` job writes
the Lighthouse ones, and the `reports` job runs `scripts/assemble-reports.ts` to
lay them out; the `build` job adds the result to the site. Lighthouse audits
each page in turn, except the `/reports/` pages, which only display other
reports. After each shard's audits, `scripts/lighthouse-insights.ts` fails the
job when a page scores below 1 on the render-blocking, network-dependency-tree,
unused-JavaScript or unused-CSS insight. The job is a matrix of shards
(`LIGHTHOUSE_SHARD=<n>/<total>` runs one slice locally). Add a shard to the
matrix in `ci.yml` when a shard gets close to its timeout.

The `test` job installs `lcov` (for `genhtml`) and `lcov_cobertura` itself, so
neither is a local requirement.
Lighthouse needs Node 22.19 or newer and the Chromium Playwright installs. A
push to `main` always runs every job, because a deploy replaces the whole site
and would otherwise drop the reports.
