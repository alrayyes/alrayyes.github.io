## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Badges show in colour without the repeated ones

A row's badge strip SHALL show each README badge in its own colours, and SHALL leave out the `ci`, `coverage` and `license` badges, which the row already states in words, a bar and text. The left-out badges stay in the data.

#### Scenario: A repo with CI and coverage badges

- **WHEN** a repo's README has a CI, a coverage and a `release` badge
- **THEN** the strip shows only the release badge, and it has no grey filter or reduced opacity

#### Scenario: The CI stat

- **WHEN** the page renders
- **THEN** "repos with a CI badge" still equals the count derived from the data
