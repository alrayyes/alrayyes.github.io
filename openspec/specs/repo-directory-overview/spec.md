# repo-directory-overview Specification

## Purpose

Defines the summary and shortcuts at the top of the Repositories page, so a visitor sees the size of the directory and can reach the filter quickly.

## Requirements

### Requirement: Stats strip

The page SHALL show a strip with the repo count, the API and SDK counts and the number of repos with a CI badge, each derived from the data and nothing else.

#### Scenario: Counts match the data

- **WHEN** the page renders
- **THEN** each figure equals the count derived from the catalogue, and no coverage average or refresh time is shown

### Requirement: Filter shortcut

Pressing `/` while focus is not in a text field SHALL focus the name filter without typing the key into it.

#### Scenario: Outside a field

- **WHEN** focus is on the page body and the visitor presses `/`
- **THEN** the name filter takes focus and stays empty

#### Scenario: Inside a field

- **WHEN** focus is in a text field and the visitor presses `/`
- **THEN** the character is typed

### Requirement: Reset control

The control that clears every filter SHALL read "Reset".

#### Scenario: Filters set

- **WHEN** any filter is set
- **THEN** a control reading "Reset" is shown and clears them all

### Requirement: Badges show in colour without the repeated ones

A row's badge strip SHALL show each README badge in its own colours, and SHALL leave out the `ci` and `coverage` badges, which the row already states in words and a bar. The left-out badges stay in the data.

#### Scenario: A repo with CI and coverage badges

- **WHEN** a repo's README has a CI, a coverage and a `release` badge
- **THEN** the strip shows only the release badge, and it has no grey filter or reduced opacity

#### Scenario: The CI stat

- **WHEN** the page renders
- **THEN** "repos with a CI badge" still equals the count derived from the data

### Requirement: Fixed columns

From a card width of 48rem a row SHALL show a CI pill, a coverage bar with its percent, the lowest Lighthouse score with its category, a Docs button and a Reports button in fixed columns. A value a repo doesn't have SHALL leave its column empty, with no stand-in.

#### Scenario: Same columns on every row

- **WHEN** the viewport is 1280px wide
- **THEN** the five columns sit at the same distance from the row's right edge on every row, whichever values it has

#### Scenario: No docs

- **WHEN** a repo has no `docs`
- **THEN** its row has no Docs button

### Requirement: Columns on a phone

Below 48rem the columns SHALL become labelled pills that wrap, and the page SHALL NOT scroll sideways at 320px.

#### Scenario: Narrow viewport

- **WHEN** the viewport is 320px wide
- **THEN** the CI pill reads "CI passing" and the page's scroll width is no more than its client width

### Requirement: Column header

Each card SHALL have a column header above its rows that screen readers skip.

#### Scenario: Header hidden from assistive technology

- **WHEN** a card is wide enough for the columns
- **THEN** its header row is `aria-hidden`

### Requirement: Lowest score

The Lighthouse pill SHALL show the lowest score a repo has and its category, whether the repo has one, two or three categories.

#### Scenario: Fewer than four categories

- **WHEN** a repo's reports carry two categories
- **THEN** the pill shows the lower of the two with its category name
