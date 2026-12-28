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
const number = `\${{ github.event.pull_request.number }}`;
// A late `edited` event carries the old head, and would cancel the new head's
// run unless the group names it.
const head = `\${{ github.event.pull_request.head.sha }}`;
// The release job's runs without the label are skipped, and a skipped run in the
// same group would still cancel the one arming auto-merge.
const labelled = `\${{ contains(github.event.pull_request.labels.*.name, 'autorelease: pending') }}`;

test.each([
  ["pr-title", `pr-title-${number}-${head}`],
  ["dependabot-auto-merge", `dependabot-auto-merge-${number}`],
  ["release-auto-merge", `release-auto-merge-${number}-${labelled}`],
])("%s cancels the older run of the same pull request", (name, group) => {
  expect(workflow(name).concurrency).toEqual({
    group,
    "cancel-in-progress": true,
  });
});

// github.actor is whoever triggered the run, which another actor can arrange.
// The author and the head repository belong to the pull request itself.
test("dependabot auto-merge is gated on the pull request's author and head repository", () => {
  // The whole condition: a substring check would pass `||` for `&&`.
  expect(workflow("dependabot-auto-merge").jobs["auto-merge"]?.if).toBe(
    "github.event.pull_request.user.login == 'dependabot[bot]' && " +
      "github.event.pull_request.head.repo.full_name == github.repository",
  );
});

// A merge armed with GITHUB_TOKEN raises no push event, so nothing on main
// runs. pull_request_target gives Dependabot's run the secret, and runs main's
// copy of the workflow, so it must never check out the pull request.
test("dependabot auto-merge arms with a token that triggers the push pipelines", () => {
  const { on, permissions, jobs } = workflow("dependabot-auto-merge") as unknown as {
    on: unknown;
    permissions: unknown;
    jobs: Record<string, { steps: unknown[] }>;
  };
  expect(on).toBe("pull_request_target");
  expect(permissions).toEqual({});
  // The whole job list and step: another job, or anything added to `run`,
  // could check out and execute the pull request with the token.
  expect(Object.keys(jobs)).toEqual(["auto-merge"]);
  expect(jobs["auto-merge"]?.steps).toEqual([
    {
      name: "Enable auto-merge",
      run: 'gh pr merge --auto --squash "$PR_URL"',
      env: {
        PR_URL: `\${{ github.event.pull_request.html_url }}`,
        GH_TOKEN: `\${{ secrets.RELEASE_TOKEN }}`,
      },
    },
  ]);
});
