# repo-report-overview Specification

## Purpose

The per-repo report page at `/reports/<repo>/`: it shows a repo's test totals, coverage and Lighthouse scores, and leads each card to the report that holds the detail, HTML first.

## Requirements

### Requirement: Header

The page at `/reports/<repo>/` SHALL show the repo's name and links, the
language it is written in, and a CI pill, each only when the data has it.

#### Scenario: A Go repo

- **WHEN** a visitor opens the page of a repo the catalogue lists as Go and CI
  passes
- **THEN** it says "Written in Go" and shows "CI passing"

### Requirement: Tests card

The page SHALL show a Tests card for a repo that publishes tests, with the
total, the outcome and the run time. It SHALL link "Open test report" to the
catalogue's test report where the repo has an HTML one. Without one, a repo
with more than one JUnit file SHALL link the per-suite page, and a repo with
one file SHALL have no button.

#### Scenario: HTML test report

- **WHEN** the repo's `reports.tests` ends in `.html`
- **THEN** the card has an "Open test report" link to it

#### Scenario: Folder of JUnit files

- **WHEN** the repo's `reports.tests` is a folder, which only lists JUnit
  files, and the repo has more than one
- **THEN** the card links "Results per test suite" and has no "Open test
  report"

#### Scenario: One JUnit file

- **WHEN** the repo's `reports.tests` is one `.xml` file
- **THEN** the card has no link

### Requirement: Coverage card

The page SHALL show a Coverage card for a repo with an HTML coverage report:
the percent and a bar, a line naming the tool the catalogue records in
`reports.coverageTool` with a link to its docs, and "Open coverage report".

#### Scenario: Go coverage

- **WHEN** the repo's `coverageTool` is `go`
- **THEN** the card names `go tool cover`

### Requirement: Lighthouse card

The page SHALL show a Lighthouse card for a repo that publishes Lighthouse
reports, with a ring per category the repo has scores for and "Open Lighthouse
reports".

#### Scenario: No Lighthouse report

- **WHEN** the repo publishes none
- **THEN** the page has no Lighthouse card

### Requirement: Raw files last

The page SHALL end with a "Raw files" list, after every report card, holding
each file that is not an HTML report. Each entry SHALL give the file name, one
line on its format, a link to the format's project, View and Download.

#### Scenario: LCOV

- **WHEN** the repo publishes the file `lcov.info`
- **THEN** it is listed with a link to LCOV

#### Scenario: Only HTML

- **WHEN** a repo publishes only HTML reports
- **THEN** the page has no Raw files list
