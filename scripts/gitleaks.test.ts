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

test.each([
  ["pre-commit", "--pre-commit --staged"],
  ["pre-push", "--not --remotes"],
])("%s scans with %s", (hook, flags) => {
  const hooks = Bun.YAML.parse(read("lefthook.yml")) as Record<
    string,
    { jobs: { name: string; run: string; glob?: string }[] }
  >;
  const job = hooks[hook]?.jobs.find((j) => j.name === "gitleaks");
  expect(job?.run).toStartWith("./scripts/gitleaks.sh git ");
  expect(job?.run).toContain(flags);
  expect(job?.run).toContain("--redact");
  // A secret can be in any file.
  expect(job?.glob).toBeUndefined();
});
