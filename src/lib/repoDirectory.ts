// What the front page lists: one row per repo that publishes reports, sorted
// A to Z, each API followed by its SDKs. Pure functions over the catalogue, so the page only renders. The
// reports link straight to the report itself: the Tests pill to the runner's
// HTML report (or the per-suite page), the coverage bar to the HTML coverage
// report. The raw XML and LCOV files list under the row.
import type { CiStatus } from "../../scripts/ci-status";
import type { Totals } from "../../scripts/tests-repos";
import type { Api, Badge } from "../data/apis";
import type { OtherRepo } from "../data/repos";
import type { GroupType, RepoGroup } from "./repoGroups";
import { coverageReport, type RawFile, rawFiles, testReport } from "./repoReportPage";
import { repoName, reportSections } from "./reportsIndex";

export const KINDS = ["All", "API", "SDK", "Scaffold", "Other"] as const;
export type KindFilter = (typeof KINDS)[number];
type RepoKind = Exclude<KindFilter, "All">;

export type { CiStatus };

export const CI_FILTERS = ["Any", "Passing", "Failing"] as const;
export type CiFilter = (typeof CI_FILTERS)[number];

// The licence filter's "everything" value; every other value is a licence in
// the data.
export const ANY_LICENCE = "Any";

export type { RawFile };

export interface DirectoryRow {
  name: string;
  kind: RepoKind;
  repo: string;
  spec?: string;
  docs?: string;
  // The repo's component catalogue, a path under /storybook/.
  storybook?: string;
  // The project's own public site or demo.
  site?: string;
  lighthouse?: string;
  // Where the Tests pill goes: the runner's HTML report, or the per-suite page.
  testsHref?: string;
  // The summed test totals from the build-time snapshot, if the repo has any.
  testTotals?: Totals;
  // The repo's HTML coverage report.
  coverage?: string;
  raw: RawFile[];
  // The badges from the repo's README, in README order.
  badges: Badge[];
  license: string;
  // The result of the newest completed CI run, from the build-time snapshot.
  ciStatus: CiStatus;
  // The repo's average Lighthouse scores from the build-time snapshot, if it has them.
  lighthouseScores?: Record<string, number>;
  // The repo's line coverage as a whole percent, from the build-time snapshot.
  coveragePercent?: number;
  // The id of the group repos.json puts this repo in, if any.
  group?: string;
  // An API's SDKs, listed under it. Empty for every other kind.
  sdks: DirectoryRow[];
}

const UNKNOWN_LICENCE = "Unlicensed";

// What a row prints for its licence: the value, or words for a repo without one.
export const licenceLabel = (license: string): string =>
  license === UNKNOWN_LICENCE ? "No licence" : license;

const kindOf = (kind: string): RepoKind =>
  kind === "API" || kind === "SDK" || kind === "Scaffold" ? kind : "Other";

interface Known {
  spec?: string;
  docs?: string;
  storybook?: string;
  site?: string;
  badges: Badge[];
  license: string;
  group?: string;
}

// A repo's own spec, docs, badges and licence, from the entry that names it.
function knownAbout(apis: Api[], others: OtherRepo[]): Map<string, Known> {
  const known = new Map<string, Known>();
  for (const other of others) {
    known.set(repoName(other.repo), {
      docs: other.docs,
      storybook: other.storybook,
      site: other.site,
      badges: other.badges,
      license: other.license,
      group: other.group,
    });
  }
  for (const api of apis) {
    const { badges, license } = api;
    known.set(repoName(api.repo), {
      spec: api.spec,
      docs: api.docs,
      storybook: api.storybook,
      badges,
      license,
      group: api.group,
    });
    for (const sdk of api.sdks) {
      const { badges, license } = sdk;
      known.set(repoName(sdk.repo), { docs: sdk.docs, badges, license });
    }
  }
  return known;
}

// SDK repo name -> the API repo it belongs to.
function sdkParents(apis: Api[]): Map<string, string> {
  const parents = new Map<string, string>();
  for (const api of apis) {
    for (const sdk of api.sdks) parents.set(repoName(sdk.repo), repoName(api.repo));
  }
  return parents;
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

// An API or SDK with no reports has no section in the reports index, but the
// front page lists every repo, so it still gets a row.
function unreportedCatalogue(
  apis: Api[],
  others: OtherRepo[],
  pages: string[],
): { name: string; kind: string; repo: string; files: [] }[] {
  const listed = new Set(reportSections({ pages, apis, others }).map((section) => section.name));
  return apis
    .flatMap((api) => [
      { name: repoName(api.repo), kind: "API", repo: api.repo, files: [] as [] },
      ...api.sdks.map((sdk) => ({
        name: repoName(sdk.repo),
        kind: "SDK",
        repo: sdk.repo,
        files: [] as [],
      })),
    ])
    .filter((entry) => !listed.has(entry.name));
}

export function directoryRows({
  pages,
  apis,
  others,
  ciStatus = {},
  lighthouseScores = {},
  coveragePercent = {},
  lighthousePages = {},
  tests = {},
  junit = {},
  docsPages = {},
}: {
  pages: string[];
  apis: Api[];
  others: OtherRepo[];
  ciStatus?: Record<string, CiStatus>;
  lighthouseScores?: Record<string, Record<string, number>>;
  coveragePercent?: Record<string, number>;
  // Each repo's audited page reports, as links. A repo with exactly one page
  // gets that report, since a table of one row only links onward.
  lighthousePages?: Record<string, string[]>;
  tests?: Record<string, Totals>;
  // Each repo's JUnit files, so a repo with several gets the per-suite page.
  junit?: Record<string, string[]>;
  // Repos with generated docs under /docs/. Their Docs button opens those.
  docsPages?: Record<string, unknown>;
}): DirectoryRow[] {
  const known = knownAbout(apis, others);
  const parents = sdkParents(apis);
  const all = [
    ...reportSections({ pages, apis, others, junit }),
    ...unreportedCatalogue(apis, others, pages),
  ]
    .map((section): DirectoryRow => {
      const detail = `/reports/${section.name}/`;
      const inGroup = (group: string) => section.files.filter((file) => file.group === group);
      const { badges = [], license = UNKNOWN_LICENCE, ...links } = known.get(section.name) ?? {};
      return {
        name: section.name,
        kind: kindOf(section.kind),
        repo: section.repo,
        ...links,
        ...(section.name in docsPages ? { docs: `/docs/${section.name}/` } : {}),
        badges,
        license,
        ciStatus: ciStatus[section.name] ?? "unknown",
        lighthouseScores: lighthouseScores[section.name],
        coveragePercent: coveragePercent[section.name],
        lighthouse:
          inGroup("Lighthouse").length === 0
            ? undefined
            : lighthousePages[section.name]?.length === 1
              ? lighthousePages[section.name][0]
              : `${detail}lighthouse/`,
        testsHref: testReport(section)?.href,
        testTotals: tests[section.name],
        coverage: coverageReport(section),
        raw: rawFiles(section),
        sdks: [],
      };
    })
    .sort(byName);

  // An SDK sits under its API when that API has a row of its own; otherwise
  // it stays in the list so it isn't lost.
  const names = new Set(all.map((row) => row.name));
  const top: DirectoryRow[] = [];
  for (const row of all) {
    const parent = parents.get(row.name);
    if (parent && names.has(parent)) all.find((other) => other.name === parent)?.sdks.push(row);
    else top.push(row);
  }
  return top;
}

// Lighthouse's four categories, in its own order, which also breaks a tie.
const CATEGORY_ORDER = ["performance", "accessibility", "best-practices", "seo"];

// The lowest score a repo has and the category it belongs to. A repo may have
// one to four categories, so this never assumes four. A category outside the
// four standard ones, such as Lighthouse's newer agentic-browsing, is ignored:
// the site shows no label for it.
export function lowestScore(
  scores: Record<string, number> | undefined,
): { category: string; score: number } | undefined {
  const entries = Object.entries(scores ?? {})
    .filter(([category]) => CATEGORY_ORDER.includes(category))
    .sort(([a], [b]) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b));
  let lowest: { category: string; score: number } | undefined;
  for (const [category, score] of entries) {
    if (lowest === undefined || score < lowest.score) lowest = { category, score };
  }
  return lowest;
}

// Every row, SDKs included, in display order.
export const flatten = (rows: DirectoryRow[]): DirectoryRow[] =>
  rows.flatMap((row) => [row, ...row.sdks]);

// Each licence in the data once, A to Z, for the licence filter.
export const licences = (rows: { license: string }[]): string[] =>
  [...new Set(rows.map((row) => row.license))].sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );

const matchesCi = (row: { ciStatus?: CiStatus }, ci: CiFilter): boolean =>
  ci === "Any" || row.ciStatus === ci.toLowerCase();

export function filterRows<
  T extends {
    name: string;
    kind: string;
    ciStatus?: CiStatus;
    license?: string;
  },
>(
  rows: T[],
  text: string,
  kind: KindFilter,
  { ci = "Any", license = ANY_LICENCE }: { ci?: CiFilter; license?: string } = {},
): T[] {
  const needle = text.trim().toLowerCase();
  return rows.filter(
    (row) =>
      row.name.toLowerCase().includes(needle) &&
      (kind === "All" || row.kind === kind) &&
      matchesCi(row, ci) &&
      (license === ANY_LICENCE || row.license === license),
  );
}

export interface DirectorySection {
  type: GroupType | "api" | "other";
  title: string;
  description?: string;
  rows: DirectoryRow[];
}

export const OTHER_TITLE = "Everything else";

// The id of a group's heading, which the card and the jump nav both use.
export const groupId = (section: Pick<DirectorySection, "type" | "title">): string =>
  `group-${section.type}-${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

// What the page shows, in order: a card per API, then each product or scaffolds
// group repos.json declares, in the order it declares them, then every repo in
// none. Which group a repo is in comes from the data alone. An API that names
// an `api` group shares its card with the repos that name it too.
export function directorySections(rows: DirectoryRow[], groups: RepoGroup[]): DirectorySection[] {
  const apiGroups = new Map(groups.filter((g) => g.type === "api").map((g) => [g.id, g]));
  const sections: DirectorySection[] = rows
    .filter((row) => row.sdks.length > 0)
    .map((row) => {
      const group = row.group ? apiGroups.get(row.group) : undefined;
      const joined = group ? rows.filter((other) => other !== row && other.group === group.id) : [];
      return {
        type: "api",
        title: group?.title ?? row.name,
        description: group?.description,
        rows: [row, ...joined],
      };
    });
  for (const { id, title, type, description } of groups) {
    if (type === "api") continue;
    const members = rows.filter((row) => row.group === id);
    if (members.length > 0) sections.push({ type, title, description, rows: members });
  }
  const placed = new Set(sections.flatMap((section) => section.rows));
  const rest = rows.filter((row) => !placed.has(row));
  if (rest.length > 0) sections.push({ type: "other", title: OTHER_TITLE, rows: rest });
  return sections;
}

export interface DirectoryStats {
  repos: number;
  apis: number;
  sdks: number;
  // Repos whose newest completed CI run passed, from the build-time snapshot.
  passing: number;
}

// The figures in the strip above the filter. Every one is counted from the
// rows, so none can say something the data doesn't.
export function directoryStats(rows: DirectoryRow[]): DirectoryStats {
  const all = flatten(rows);
  return {
    repos: all.length,
    apis: rows.filter((row) => row.sdks.length > 0).length,
    sdks: rows.reduce((sum, row) => sum + row.sdks.length, 0),
    passing: all.filter((row) => row.ciStatus === "passing").length,
  };
}

// The Tests pill: green with the count when nothing failed, red with the
// number broken (failures and errors) otherwise.
export function testsPill(
  totals: { tests: number; failed: number; errors: number },
  name: string,
): { band: "green" | "red"; label: string; description: string } {
  const broken = totals.failed + totals.errors;
  return broken === 0
    ? {
        band: "green",
        label: `✓ ${totals.tests}`,
        description: `${totals.tests} tests in ${name}, all passing`,
      }
    : {
        band: "red",
        label: `${broken} failed`,
        description: `${broken} failed of ${totals.tests} tests in ${name}`,
      };
}
