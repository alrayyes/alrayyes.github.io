## ADDED Requirements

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
