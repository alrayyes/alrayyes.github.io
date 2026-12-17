## MODIFIED Requirements

### Requirement: Fixed columns

From a card width of 48rem a row SHALL show a CI pill, a Tests pill, a coverage bar with its percent, the lowest Lighthouse score as a number and a Docs button in fixed columns. A value a repo doesn't have SHALL leave its column empty, with no stand-in.

#### Scenario: Same columns on every row

- **WHEN** the viewport is 1280px wide
- **THEN** the five columns sit at the same distance from the row's right edge on every row, whichever values it has

#### Scenario: No docs

- **WHEN** a repo has no `docs`
- **THEN** its row has no Docs button

## ADDED Requirements

### Requirement: Tests pill

A row for a repo with test totals SHALL show a pill after CI: green with the passing count when nothing failed, red with "N failed" otherwise. Its accessible name SHALL give the count and whether all pass. It SHALL link straight to the runner's HTML report, or to the per-suite page when the repo has several JUnit files and no HTML report, and be plain text when it has neither.

#### Scenario: All passing

- **WHEN** a repo's totals have no failures or errors
- **THEN** the pill reads "✓" and the count, and its name says "all passing"

#### Scenario: One JUnit file

- **WHEN** a repo publishes one JUnit file and no HTML report
- **THEN** the pill is plain text, not a link

### Requirement: Coverage bar opens the report

The coverage bar SHALL link to the repo's HTML coverage report, and be plain when the repo has none. No link on a row SHALL go to `/reports/<repo>/`.

#### Scenario: No HTML coverage report

- **WHEN** a repo has a coverage percent and no HTML coverage report
- **THEN** the bar is not a link

### Requirement: Raw files on the row

A row for a repo with XML or LCOV files SHALL list them in a closed `<details>` element, "Raw files (n)", each with a download link and a line on its format that links to the format's project.

#### Scenario: Open the list

- **WHEN** a visitor opens "Raw files" on a row
- **THEN** each file has a link with the `download` attribute and its format's name links to its spec

### Requirement: Row anchor

Each row SHALL have the id `repo-<name>`, so a link can land on it.

#### Scenario: Link to a row

- **WHEN** a visitor opens `/#repo-tempus-fugit`
- **THEN** the row for `tempus-fugit` has that id
