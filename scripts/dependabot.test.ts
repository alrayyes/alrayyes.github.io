import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Update = {
  "package-ecosystem": string;
  directory: string;
  groups?: Record<string, { "update-types"?: string[] }>;
};

const { updates } = Bun.YAML.parse(
  readFileSync(new URL("../.github/dependabot.yml", import.meta.url), "utf8"),
) as { updates: Update[] };

// An ungrouped major bump gets a sentence-case title, which commitlint rejects.
test.each(updates.map((u) => [u["package-ecosystem"], u.directory, u] as const))(
  "%s in %s groups its majors apart from minor and patch",
  (_ecosystem, _directory, update) => {
    const types = Object.values(update.groups ?? {}).map((group) => group["update-types"]);
    expect(types).toContainEqual(["major"]);
    expect(types).toContainEqual(["minor", "patch"]);
  },
);

// Dependabot resolves an update under .github/ and then gets a 400 when it
// opens the pull request, so a pin kept there is never bumped.
test("no Dependabot directory is under .github", () => {
  expect(updates.map((u) => u.directory).filter((d) => d.startsWith("/.github"))).toEqual([]);
});

test.each([
  ["vale", "scripts/vale.sh"],
  ["ltex", "scripts/lint-mechanics.sh"],
])("Dependabot watches docker/%s, the pin %s reads", (name, script) => {
  expect(updates.map((u) => `${u["package-ecosystem"]} ${u.directory}`)).toContain(
    `docker /docker/${name}`,
  );
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  expect(read(`docker/${name}/Dockerfile`)).toMatch(/^FROM \S+:\S+@sha256:[0-9a-f]{64}$/m);
  expect(read(script)).toContain(`docker/${name}/Dockerfile`);
});
