import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };

// Agents load CLAUDE.md, not CONTRIBUTING.md, so the tiers are named there.
test.each(["test:unit", "test:storybook", "test:e2e"])("CLAUDE.md names `bun run %s`", (name) => {
  expect(scripts[name]).toBeDefined();
  expect(read("CLAUDE.md")).toContain(`\`bun run ${name}\``);
});

test("a change to CLAUDE.md alone cuts no release", () => {
  const { packages } = JSON.parse(read("release-please-config.json"));
  expect(packages["."]["exclude-paths"]).toContain("CLAUDE.md");
});

test("CLAUDE.md stays under 200 lines", () => {
  expect(read("CLAUDE.md").split("\n").length).toBeLessThan(200);
});
