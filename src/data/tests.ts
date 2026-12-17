// Each repo's summed test totals and JUnit file URLs, loaded from tests.json.
// scripts/tests-repos.ts writes it from the repo's published JUnit files: the
// `build` job in ci.yml runs it just before the deploy build, and the copy in
// git is a seed so a local build and the tests don't need the network. The
// numbers are as of the last site build, not the latest run.
import type { RepoTests } from "../../scripts/tests-repos";
import snapshot from "./tests.json";

export const testsByRepo = snapshot.repos as Record<string, RepoTests>;

export const junitFiles: Record<string, string[]> = Object.fromEntries(
  Object.entries(testsByRepo).map(([name, { files }]) => [name, files]),
);
