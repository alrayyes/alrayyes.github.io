## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Stats strip

The page SHALL show a strip with the repo count, the API and SDK counts and the
number of repos with a CI badge, each derived from the data and nothing else.

#### Scenario: Counts match the data

- **WHEN** the page renders
- **THEN** each figure equals the count derived from the catalogue, and no
  coverage average, Lighthouse average or refresh time is shown
