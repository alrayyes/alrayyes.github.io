# project-docs Specification

## Purpose

Generated HTML documentation for every public catalogue repo, at `/docs/`.

## Requirements

### Requirement: Docs pages come from each repo's own files

The pull script SHALL read `README.md` and `docs/*.md` from every public
catalogue repo and write them under `src/content/docs/docs/<repo>/`. The
README becomes the Overview, without its H1 and badge lines. Every file
under `docs/` takes its H1 as the title, and links between `.md` files point at the
generated routes. A repo whose lookup fails keeps its previous pages, and a
private repo is skipped.

#### Scenario: A README becomes the Overview

- **WHEN** a repo's README starts with an H1 and badge lines
- **THEN** its Overview page has neither

#### Scenario: Links between files resolve

- **WHEN** a docs file links to `other.md#a`
- **THEN** the generated page links to `/docs/<repo>/other/#a`

#### Scenario: One repo fails

- **WHEN** a lookup for one repo throws
- **THEN** that repo keeps its committed pages and the others are refreshed

### Requirement: Landing page

`/docs/` SHALL list one card per repo with its description and page count.

#### Scenario: Card per repo

- **WHEN** `/docs/` is visited
- **THEN** every repo with pages has a card naming its page count

### Requirement: Docs button follows the generated pages

The Docs button SHALL open `/docs/<repo>/` when the repo has generated pages,
else the SDK's API reference, else it SHALL NOT be shown.

#### Scenario: Both exist

- **WHEN** a repo has generated pages and an API reference
- **THEN** Docs opens the generated pages

#### Scenario: Neither exists

- **WHEN** a repo has neither
- **THEN** its row has no Docs button

### Requirement: The pulled pages are committed as a seed

The generated pages and `src/data/docs.json` SHALL be committed, so a build
with no network, such as the unit, end-to-end and Lighthouse jobs, serves the
same docs as the deploy build, which refreshes them first. A repo that is
private, has no README or is not this site's to publish, such as the `wiki`
Quartz fork, SHALL have no pages.

#### Scenario: A build with no network

- **WHEN** `bun run build` runs with no access to GitHub
- **THEN** `/docs/` lists the repos in the committed index
