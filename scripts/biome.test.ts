import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

// Lints a snippet as a real file in a throwaway folder: `--stdin-file-path`
// prints no diagnostics.
function lint(name: string, code: string) {
  const dir = mkdtempSync(join(root, "scripts/.probe-"));
  try {
    writeFileSync(join(dir, name), code);
    const run = Bun.spawnSync(["bunx", "biome", "lint", "--vcs-enabled=false", join(dir, name)], {
      cwd: root,
    });
    return { exitCode: run.exitCode, output: `${run.stdout}${run.stderr}` };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

// Sixteen ifs in a row, one over the limit of 15.
const complex = `export function f(a: number) {\n${"  if (a) a--;\n".repeat(16)}  return a;\n}\n`;

test.each([
  ["noExcessiveCognitiveComplexity", "probe.ts", complex],
  [
    "noSkippedTests",
    "probe.test.ts",
    'import { test } from "bun:test";\ntest.skip("x", () => {});\n',
  ],
  [
    "noExportsInTest",
    "probe.test.ts",
    'import { test } from "bun:test";\nexport const a = 1;\ntest("x", () => {});\n',
  ],
])("lint fails on %s", (rule, name, code) => {
  const { exitCode, output } = lint(name, code);
  expect(output).toContain(rule);
  expect(exitCode).not.toBe(0);
});

// biome.json's overrides: files that were over the limit when it was turned on.
// biome.json takes no comments, so the rule lives here. Only remove entries:
// split the function and drop its file.
test("the files allowed to be complex don't grow", () => {
  const { overrides } = Bun.JSONC.parse(
    readFileSync(new URL("../biome.json", import.meta.url), "utf8"),
  ) as { overrides: { includes: string[] }[] };
  expect(overrides.flatMap((override) => override.includes)).toEqual([
    "scripts/storybook-screenshots.ts",
    "src/lib/repoGroups.ts",
    "src/scripts/repoReports.ts",
  ]);
});
