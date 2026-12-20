# alrayyes.github.io

An Astro site that lists the repositories and publishes their reports.
`README.md` says how to run it and `CONTRIBUTING.md` how a change lands.

## Test tiers

Put a new test in the lowest tier that can prove it, and write it first.

| Tier            | Command                  | What belongs there                   |
| --------------- | ------------------------ | ------------------------------------ |
| Unit            | `bun run test:unit`      | Logic, scripts and config            |
| Storybook smoke | `bun run test:storybook` | The component catalogue still builds |
| Playwright      | `bun run test:e2e`       | What a visitor sees and does         |

- **Unit**: `bun test` over the `*.test.ts` files beside the code in `src/` and
  `scripts/`. Logic goes in `src/lib` with its test beside it. Each branch and
  edge case is asserted here.
- **Storybook smoke**: one test, `scripts/storybook-smoke.ts`. A new component
  state is a fixture and a story (`docs/storybook.md`), not another test.
- **Playwright**: `tests/`, against the built site, one journey per page with an
  axe scan inside it. A new browser test says why no lower tier can catch it.

`bun run test` runs unit and Playwright, not the Storybook smoke.
