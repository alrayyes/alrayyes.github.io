# Spec Delta

## ADDED Requirements

### Requirement: Badges show in colour without the repeated ones

A row's badge strip SHALL show each README badge in its own colours, and SHALL leave out the `ci` and `coverage` badges, which the row already states in words and a bar. The left-out badges stay in the data.

#### Scenario: A repo with ci and coverage badges

- **WHEN** a repo's README has a `ci`, a `coverage` and a `release` badge
- **THEN** the strip shows only the release badge, and it has no grey filter or reduced opacity

#### Scenario: The CI stat

- **WHEN** the page renders
- **THEN** "repos with a CI badge" still equals the count derived from the data
