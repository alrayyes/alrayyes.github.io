## ADDED Requirements

### Requirement: Table of pages ordered by score

A repo whose scores are stored SHALL show a table with one row per audited page
and one column per category that any page has a score for. Rows SHALL be sorted
by each page's lowest score, lowest first, and a tie by path. The page path
SHALL link to the page's HTML report.

#### Scenario: Worst page first

- **WHEN** one page scores Performance 40 and another 90
- **THEN** the 40 row comes first

### Requirement: A missing score is an empty cell

A page with no score in a category SHALL have an empty cell there, and SHALL NOT
count towards that category's average.

#### Scenario: One category missing

- **WHEN** one page has no SEO score
- **THEN** its SEO cell is empty and the SEO average is over the other pages

### Requirement: Colour is not the only signal

Each score cell, the average included, SHALL state its band (Good, Needs
improvement or Poor) in words for screen readers.

#### Scenario: Band in words

- **WHEN** a cell shows 96
- **THEN** a screen reader hears "96 Good"

### Requirement: Raw files

The JSON report of each page SHALL be in a collapsed "Raw files" list that links
the Lighthouse viewer.

#### Scenario: Collapsed by default

- **WHEN** the page loads
- **THEN** the list is closed and opens to a link per JSON file

## MODIFIED Requirements

### Requirement: Site average

The table SHALL have a first row, "Average of N pages", holding for each
category the rounded mean of the pages' representative runs.

#### Scenario: Mean of the representative runs

- **WHEN** two pages' representative runs score Performance 96 and 91, and a
  third run of the first page scored 40
- **THEN** the average Performance is 94

### Requirement: No scores, no tiles

A repo with no stored scores SHALL show no table and no average, and its report
links SHALL stay.

#### Scenario: Directory without a manifest

- **WHEN** the directory lists reports but has no `manifest.json`
- **THEN** each row shows only its HTML and JSON links and no average appears

### Requirement: Fits a phone

At 320px wide the page SHALL NOT scroll sideways. The table SHALL scroll inside
a region that has an accessible name, and long paths SHALL break.

#### Scenario: Phone

- **WHEN** the viewport is 320px wide
- **THEN** the page has no horizontal scroll

## REMOVED Requirements

### Requirement: Rows show the four scores as percentages

**Reason**: A table cell shows the plain score out of 100, and the band is
stated in words for screen readers, so the percent text and the tiles go.
