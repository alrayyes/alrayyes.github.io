## MODIFIED Requirements

### Requirement: Fixed columns

From a card width of 48rem a row SHALL show a CI pill, a coverage bar with its percent, the lowest Lighthouse score as a number, a Docs button and a Reports button in fixed columns. A value a repo doesn't have SHALL leave its column empty, with no stand-in.

#### Scenario: Same columns on every row

- **WHEN** the viewport is 1280px wide
- **THEN** the five columns sit at the same distance from the row's right edge on every row, whichever values it has

#### Scenario: No docs

- **WHEN** a repo has no `docs`
- **THEN** its row has no Docs button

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
