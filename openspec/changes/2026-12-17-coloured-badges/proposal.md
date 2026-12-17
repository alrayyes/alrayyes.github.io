# Proposal

## Why

The README badges on each repo row are grey until hovered, so a red or amber state is hidden. The row already says "CI passing" or "CI failing" and shows the coverage figure, so the CI and coverage badges only repeat it. Ryan approved the front-page screens on 2026-12-17 (issue #372).

## What Changes

- Badges show in their own colours, with no reduced opacity or grey filter on hover or focus.
- The `ci` and `coverage` badges are not shown in the strip. They stay in the data.

## Capabilities

### Modified Capabilities

- `repo-directory-overview`: how a row's badge strip reads.

## Impact

- `src/components/RepoBadges.astro`, its Storybook render, and `tests/directory.spec.ts`.
