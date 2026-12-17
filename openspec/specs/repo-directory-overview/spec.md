# repo-directory-overview Specification

## Purpose

Defines the summary and shortcuts at the top of the Repositories page, so a visitor sees the size of the directory and can reach the filter quickly.

## Requirements

### Requirement: Stats strip

The page SHALL show a strip with the repo count, the API and SDK counts and the
number of repos with a CI badge, each derived from the data and nothing else.

#### Scenario: Counts match the data

- **WHEN** the page renders
- **THEN** each figure equals the count derived from the catalogue, and no
  coverage average, Lighthouse average or refresh time is shown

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

A row's badge strip SHALL show each README badge in its own colours, and SHALL leave out the `ci`, `coverage` and `license` badges, which the row already states in words, a bar and text. The left-out badges stay in the data.

#### Scenario: A repo with CI and coverage badges

- **WHEN** a repo's README has a CI, a coverage and a `release` badge
- **THEN** the strip shows only the release badge, and it has no grey filter or reduced opacity

#### Scenario: The CI stat

- **WHEN** the page renders
- **THEN** "repos with a CI badge" still equals the count derived from the data

### Requirement: Fixed columns

From a card width of 48rem a row SHALL show a CI pill, a coverage bar with its percent, the lowest Lighthouse score as a number, a Docs button and a Reports button in fixed columns. A value a repo doesn't have SHALL leave its column empty, with no stand-in.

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

The Lighthouse pill SHALL show only the lowest score a repo has, as a number with the Lighthouse icon. The lowest SHALL be taken from performance, accessibility, best practices and SEO only, whether the repo has one to four of them. The category SHALL be in the pill's title and accessible name, and only when the score is under 100.

#### Scenario: Fewer than four categories

- **WHEN** a repo's reports carry two categories
- **THEN** the pill shows the lower of the two as a number, with no category in its visible text

#### Scenario: An extra category

- **WHEN** a repo's reports carry a category outside the four standard ones
- **THEN** it doesn't count towards the lowest and its key appears nowhere

#### Scenario: Everything at 100

- **WHEN** every standard score is 100
- **THEN** neither the pill's title nor its accessible name mentions a category

#### Scenario: The text fits its column

- **WHEN** the viewport is 1280px or 768px wide
- **THEN** every pill's visible text sits inside the pill

### Requirement: Groups jump nav

Under the stats strip the page SHALL show a "Groups" nav with one link per
group. Each link SHALL go to that group's heading. A link SHALL be hidden while
the filters leave its group with no rows.

#### Scenario: A link lands on its heading

- **WHEN** a visitor follows a group's link
- **THEN** the URL hash is the id of that group's heading

#### Scenario: A filtered-out group

- **WHEN** a filter hides every row of a group
- **THEN** that group's link is hidden

### Requirement: One-sentence intro

The intro under the page title SHALL be one sentence.

#### Scenario: Intro

- **WHEN** the page renders
- **THEN** the intro has one sentence and does not describe each link kind

### Requirement: Licence on the row

A row SHALL show its licence as plain text after the kind label, in the kind label's quiet style without a box. A repo marked `Unlicensed` SHALL read "No licence". The licence text SHALL wrap under the name on a narrow card and SHALL NOT move the fixed columns.

#### Scenario: Every row shows its licence

- **WHEN** the page renders
- **THEN** every row's licence text equals the value the Licence filter uses for it, with "No licence" for `Unlicensed`

#### Scenario: Not shown twice

- **WHEN** a repo's README has a licence badge
- **THEN** the badge strip leaves it out

#### Scenario: A narrow card

- **WHEN** the viewport is 390px wide
- **THEN** nothing scrolls sideways and the licence stays inside its card
