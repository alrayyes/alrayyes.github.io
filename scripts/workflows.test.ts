import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Workflow = {
  concurrency?: { group: string; "cancel-in-progress": boolean };
  jobs: Record<string, { if?: string }>;
};

function workflow(name: string) {
  return Bun.YAML.parse(
    readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8"),
  ) as Workflow;
}

// Keyed on the pull request: under pull_request_target github.ref is the base
// branch, which would let one pull request cancel another's run.
test.each(["pr-title", "dependabot-auto-merge", "release-auto-merge"])(
  "%s cancels the older run of the same pull request",
  (name) => {
    expect(workflow(name).concurrency).toEqual({
      group: `${name}-\${{ github.event.pull_request.number }}`,
      "cancel-in-progress": true,
    });
  },
);

// github.actor is whoever triggered the run, which another actor can arrange.
// The author and the head repository belong to the pull request itself.
test("dependabot auto-merge is gated on the pull request's author and head repository", () => {
  // The whole condition: a substring check would pass `||` for `&&`.
  expect(workflow("dependabot-auto-merge").jobs["auto-merge"]?.if).toBe(
    "github.event.pull_request.user.login == 'dependabot[bot]' && " +
      "github.event.pull_request.head.repo.full_name == github.repository",
  );
});
