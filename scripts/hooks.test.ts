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
  const hooks = Bun.YAML.parse(readFileSync(new URL("../lefthook.yml", import.meta.url), "utf8"));

  // lefthook's default matcher reads `**/` as one directory or more, so only a
  // bare `*`, which already crosses directories, also matches README.md. The
  // globs are compared as written: Bun.Glob would accept `**/*.md` at the root.
  test.each([
    ["prettier", "*.{md,yml,yaml,astro}"],
    ["markdownlint", "*.{md,yml,yaml,astro}"],
    ["vale", "*.md"],
    ["mechanics", "*.md"],
  ])("pre-push %s runs on a root file", (name, glob) => {
    const { jobs } = (
      hooks as { "pre-push": { jobs: { name: string; glob: string | string[] }[] } }
    )["pre-push"];
    expect([jobs.find((job) => job.name === name)?.glob].flat()).toContain(glob);
  });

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

  // A passing hook says nothing, so a failing one's error isn't buried.
  test("prints only what failed", () => {
    expect((hooks as { output?: unknown }).output).toEqual(["failure"]);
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
