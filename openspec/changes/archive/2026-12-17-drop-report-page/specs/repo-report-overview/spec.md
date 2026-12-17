## REMOVED Requirements

### Requirement: Header

**Reason**: The overview page is gone; the row says what the repo is and whether CI passes.
**Migration**: None.

### Requirement: Tests card

**Reason**: The Tests pill on the row links straight to the report.
**Migration**: Use the Tests pill.

### Requirement: Coverage card

**Reason**: The coverage bar on the row links straight to the report.
**Migration**: Use the coverage bar.

### Requirement: Lighthouse card

**Reason**: The Lighthouse pill on the row links to the table or the report.
**Migration**: Use the Lighthouse pill.

### Requirement: Raw files last

**Reason**: Raw files list on the row.
**Migration**: Open "Raw files" on the row.

## ADDED Requirements

### Requirement: Old overview URL

`/reports/<repo>/` SHALL redirect to `/#repo-<name>` with a meta refresh, `noindex` and a canonical link, for every repo that publishes reports.

#### Scenario: Old link

- **WHEN** a visitor opens `/reports/hush-hush/`
- **THEN** they land on the hush-hush row on the front page
