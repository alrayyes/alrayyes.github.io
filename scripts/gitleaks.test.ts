import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// One pin, in the file the bot reads. The hooks and CI can't drift from it.
test("docker/gitleaks/Dockerfile holds the gitleaks pin, by tag and digest", () => {
  expect(read("docker/gitleaks/Dockerfile")).toMatch(
    /^FROM ghcr\.io\/gitleaks\/gitleaks:v[\d.]+@sha256:[0-9a-f]{64}$/m,
  );
  for (const path of [".github/workflows/gitleaks.yml", "scripts/gitleaks.sh", "lefthook.yml"]) {
    expect(read(path)).not.toMatch(/go install|setup-go|GITLEAKS_VERSION|gitleaks:v\d/);
  }
});

test("Dependabot watches the pin", () => {
  const { updates } = Bun.YAML.parse(read(".github/dependabot.yml")) as {
    updates: { "package-ecosystem": string; directory: string }[];
  };
  expect(updates.map((u) => `${u["package-ecosystem"]} ${u.directory}`)).toContain(
    "docker /docker/gitleaks",
  );
});

// The whole job, so nothing can be added that skips it, narrows it to some
// files or swallows its exit code. test-secret-scan.sh runs these commands.
test.each([
  [
    "pre-commit",
    {
      name: "gitleaks",
      run: "./scripts/gitleaks.sh git --pre-commit --staged --redact --verbose --no-banner .",
    },
  ],
  [
    "pre-push",
    {
      name: "gitleaks",
      run: "./scripts/gitleaks-pre-push.sh {1} {files}",
      use_stdin: true,
      files: "echo lefthook.yml",
    },
  ],
])("%s always runs the secret scan", (hook, expected) => {
  const hooks = Bun.YAML.parse(read("lefthook.yml")) as Record<
    string,
    { jobs: { name: string }[] } & Record<string, unknown>
  >;
  expect(hooks[hook]?.jobs.find((j) => j.name === "gitleaks")).toEqual(expected);
  for (const key of ["skip", "only", "exclude_tags"]) expect(hooks[hook]?.[key]).toBeUndefined();
});
