import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Step = { if?: string; run?: string };
type Job = { needs?: string | string[]; if?: string; steps: Step[] };

const { jobs } = Bun.YAML.parse(
  readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8"),
) as { jobs: Record<string, Job> };

const gated = Object.entries(jobs).filter(([, job]) => [job.needs].flat().includes("changes"));

// GitHub counts a skipped required check as a success, so a job that waits for
// changes has to run, and fail, when changes didn't succeed.
test.each(gated)("a failed changes job fails %s", (_, job) => {
  expect(job.if).toStartWith("always() && (needs.changes.result != 'success' || ");
  const [guard] = job.steps;
  expect(guard?.if).toBe("needs.changes.result != 'success'");
  expect(Bun.spawnSync(["sh", "-ec", guard?.run ?? ""]).exitCode).not.toBe(0);
});

test("every required check that waits for changes is covered", () => {
  expect(gated.map(([name]) => name)).toEqual(
    expect.arrayContaining(["lint", "audit", "security", "test", "prose"]),
  );
});
