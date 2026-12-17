## ADDED Requirements

### Requirement: One audited page links straight to its report

The Lighthouse pill SHALL open the page's HTML report when the repo has exactly one audited page, and SHALL open the repo's Lighthouse table page when it has two or more.

#### Scenario: One audited page

- **WHEN** a repo's Lighthouse snapshot lists one page
- **THEN** its pill links to that page's `.report.html`

#### Scenario: Several audited pages

- **WHEN** a repo's snapshot lists two or more pages
- **THEN** its pill links to `/reports/<repo>/lighthouse/`
