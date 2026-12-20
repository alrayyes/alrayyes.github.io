import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// Every `run` in the file, however deep: jobs, nested groups and commands.
function runs(node: unknown): string[] {
  if (typeof node !== "object" || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    key === "run" && typeof value === "string" ? [value] : runs(value),
  );
}

// `bun run test` runs the browser suite too, but `bun run test:unit` doesn't.
const BROWSER_SUITE = /test:e2e|playwright|bun run test(?![:\w-])/;

describe("lefthook.yml", () => {
  // lefthook's default matcher reads `**/` as one directory or more, so it
  // misses a root file such as README.md. A bare `*` already crosses directories.
  test("no glob skips the repo root", () => {
    expect(readFileSync(new URL("../lefthook.yml", import.meta.url), "utf8")).not.toContain(
      '"**/*.',
    );
  });

  const hooks = Bun.YAML.parse(readFileSync(new URL("../lefthook.yml", import.meta.url), "utf8"));

  // A browser suite in a hook fails a push on a loaded machine. CI runs it.
  test("no hook runs the browser suite", () => {
    expect(runs(hooks).filter((run) => BROWSER_SUITE.test(run))).toEqual([]);
  });

  test.each([
    "bun run test",
    "bun run test\n",
    "bun run test && bun run check",
    "bun run test:e2e",
    "bunx playwright test",
  ])("counts %j as the browser suite", (run) => {
    expect(BROWSER_SUITE.test(run)).toBe(true);
  });

  test("finds a run in a nested group and in commands", () => {
    expect(
      runs({
        a: { jobs: [{ group: { jobs: [{ run: "x" }] } }] },
        b: { commands: { c: { run: "y" } } },
      }),
    ).toEqual(["x", "y"]);
  });
});
