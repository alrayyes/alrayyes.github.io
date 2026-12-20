import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Workflow = { jobs: Record<string, { if?: string }> };

function workflow(name: string) {
  return Bun.YAML.parse(
    readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8"),
  ) as Workflow;
}

// github.actor is whoever triggered the run, which another actor can arrange.
// The author and the head repository belong to the pull request itself.
test("dependabot auto-merge is gated on the pull request's author and head repository", () => {
  // The whole condition: a substring check would pass `||` for `&&`.
  expect(workflow("dependabot-auto-merge").jobs["auto-merge"]?.if).toBe(
    "github.event.pull_request.user.login == 'dependabot[bot]' && " +
      "github.event.pull_request.head.repo.full_name == github.repository",
  );
});
