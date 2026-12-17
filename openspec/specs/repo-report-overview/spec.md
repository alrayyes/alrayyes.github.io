# repo-report-overview Specification

## Purpose

The old per-repo report page at `/reports/<repo>/`, now a redirect to the repo's row on the front page, where its reports link straight to the report.

## Requirements

### Requirement: Old overview URL

`/reports/<repo>/` SHALL redirect to `/#repo-<name>` with a meta refresh, `noindex` and a canonical link, for every repo that publishes reports.

#### Scenario: Old link

- **WHEN** a visitor opens `/reports/hush-hush/`
- **THEN** they land on the hush-hush row on the front page
