// Each repo's audited pages with their Lighthouse scores, loaded from
// lighthouse-pages.json. scripts/lighthouse-pages.ts writes it from each repo's
// manifest.json: the `build` job in ci.yml runs it just before the deploy
// build, and the copy in git is a seed so a local build and the tests don't need
// the network. A repo not in it keeps the live read in src/scripts/repoReports.ts.
import type { PageScores } from "../../scripts/lighthouse-pages";
import snapshot from "./lighthouse-pages.json";

export const lighthousePagesByRepo = snapshot.repos as Record<string, PageScores[]>;
