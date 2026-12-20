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
