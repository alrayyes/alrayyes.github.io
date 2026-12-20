import { afterAll, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// The real lefthook runs the job from lefthook.yml against a stub script: it
// decides for itself whether a push is worth running a job for.
const root = resolve(import.meta.dir, "..");
const dir = mkdtempSync(join(tmpdir(), "pre-push-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const work = join(dir, "work");
const env = {
  // A hook exports GIT_DIR and friends, which would point git at this repo.
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.invalid",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.invalid",
  LEFTHOOK: "1",
  LEFTHOOK_BIN: join(root, "node_modules/.bin/lefthook"),
};
const sh = (cmd: string, cwd = work) => {
  const run = Bun.spawnSync(["sh", "-ec", cmd], { cwd, env });
  if (run.exitCode !== 0) throw new Error(`${cmd}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
};

const config = Bun.YAML.parse(readFileSync(join(root, "lefthook.yml"), "utf8")) as {
  "pre-push": { jobs: { name: string }[] };
};
const job = config["pre-push"].jobs.find((j) => j.name === "gitleaks");

mkdirSync(join(work, "scripts"), { recursive: true });
writeFileSync(join(work, "lefthook.yml"), JSON.stringify({ "pre-push": { jobs: [job] } }));
const stub = join(work, "scripts/gitleaks-pre-push.sh");
writeFileSync(stub, '#!/bin/sh\ncat >"$(dirname "$0")/../refs"\n');
chmodSync(stub, 0o755);
sh(`git init -q --bare "${join(dir, "remote.git")}"`, dir);
sh(`git init -q -b main && git add . && git commit -q -m base
git remote add origin ../remote.git && git push -q -u origin main
"$LEFTHOOK_BIN" install`);

const byHash = 'git commit-tree "HEAD^{tree}" -p HEAD -m off';

test.each([
  ["a tag on a pushed commit", "git tag v1 && echo v1"],
  ["a commit by its hash", `echo "$(${byHash}):refs/heads/off"`],
  ["a deletion", "git push -q --no-verify origin main:gone && echo :gone"],
])("lefthook runs the scan for %s", (_, refspec) => {
  rmSync(join(work, "refs"), { force: true });
  sh(`git push -q origin "$(${refspec})"`);
  expect(readFileSync(join(work, "refs"), "utf8")).toContain("refs/");
});
