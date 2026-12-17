// Each repo's line coverage as a whole percent, loaded from coverage.json.
// scripts/coverage-repos.ts writes it from the repo's published Cobertura file:
// the `build` job in ci.yml runs it just before the deploy build, and the copy
// in git is a seed so a local build and the tests don't need the network. A repo
// with no value has no readable report, and shows no pill.
import snapshot from "./coverage.json";

export const coverageByRepo = snapshot.repos as Record<string, number>;
