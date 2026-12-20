import { expect, test } from "bun:test";

// Vale's image carries these styles, so a copy in a checkout is a leftover
// that the whole-tree linters would otherwise report on.
const ignored = (path: string) =>
  Bun.spawnSync(["git", "check-ignore", "--quiet", "--no-index", path], {
    cwd: new URL("..", import.meta.url).pathname,
  }).exitCode === 0;

test.each(["styles/Google/Acronyms.yml", "styles/proselint/README.md", "styles/.synced"])(
  "%s is ignored",
  (path) => {
    expect(ignored(path)).toBe(true);
  },
);

test("the repo's own styles stay tracked", () => {
  expect(ignored("styles/House/Terms.yml")).toBe(false);
});
