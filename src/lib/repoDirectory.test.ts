import { describe, expect, test } from "bun:test";
import type { Api, Badge } from "../data/apis";
import type { OtherRepo } from "../data/repos";
import {
  CI_FILTERS,
  directoryRows,
  directorySections,
  directoryStats,
  filterRows,
  flatten,
  groupId,
  licenceLabel,
  licences,
  lowestScore,
  testsPill,
} from "./repoDirectory";
import type { RepoGroup } from "./repoGroups";

const reports = (name: string) => ({
  lighthouse: `https://apis.ryankes.eu/${name}/reports/lighthouse/`,
  tests: `https://apis.ryankes.eu/${name}/reports/tests/junit.xml`,
  coverage: `https://apis.ryankes.eu/${name}/reports/coverage/`,
  coverageXml: `https://apis.ryankes.eu/${name}/reports/coverage/coverage.xml`,
});

const badge = (kind: Badge["kind"], name: string): Badge => ({
  kind,
  label: kind,
  image: `https://img.example.test/${name}/${kind}.svg`,
  href: `https://example.test/${name}/${kind}`,
});

const apis: Api[] = [
  {
    name: "hush-hush",
    description: "Secrets.",
    repo: "https://github.com/alrayyes/Hush-Hush",
    spec: "https://example.test/openapi.yaml",
    docs: "https://example.test/docs",
    storybook: "https://example.test/storybook/hush/",
    reports: reports("Hush-Hush"),
    license: "GPL-3.0",
    badges: [badge("ci", "Hush-Hush"), badge("license", "Hush-Hush")],
    sdks: [
      {
        language: "Go",
        repo: "https://github.com/alrayyes/hush-hush-go",
        docs: "https://example.test/go",
        reports: { coverage: "https://apis.ryankes.eu/hush-hush-go/reports/coverage/" },
        license: "MIT",
        badges: [badge("coverage", "hush-hush-go")],
      },
    ],
  },
];

const others: OtherRepo[] = [
  {
    name: "scaffold-go-api",
    kind: "Scaffold",
    repo: "https://github.com/alrayyes/scaffold-go-api",
    docs: "https://example.test/scaffold-docs",
    reports: reports("scaffold-go-api"),
    license: "Unlicensed",
    badges: [],
  },
  {
    name: "bun-with-git",
    kind: "Docker image",
    repo: "https://github.com/alrayyes/bun-with-git",
    reports: {},
    license: "MIT",
    badges: [badge("ci", "bun-with-git"), badge("license", "bun-with-git")],
  },
  {
    name: "alrayyes.github.io",
    kind: "This site",
    repo: "https://github.com/alrayyes/alrayyes.github.io",
    reports: {},
    license: "GPL-3.0-or-later",
    badges: [badge("ci", "site")],
  },
];

const groups: RepoGroup[] = [
  { id: "washy-washy", title: "washy-washy", type: "product" },
  { id: "scaffolds", title: "Scaffolds", type: "scaffolds", description: "Starter templates." },
];

const rows = directoryRows({ pages: ["/src/pages/index.astro"], apis, others });
const byName = (name: string) => flatten(rows).find((row) => row.name === name);

describe("directoryRows", () => {
  test("sorts every repo A to Z, ignoring case", () => {
    expect(rows.map((row) => row.name)).toEqual([
      "alrayyes.github.io",
      "bun-with-git",
      "Hush-Hush",
      "scaffold-go-api",
    ]);
  });

  test("nests an API's SDKs under it", () => {
    expect(byName("Hush-Hush")?.sdks.map((sdk) => sdk.name)).toEqual(["hush-hush-go"]);
    expect(rows.map((row) => row.name)).not.toContain("hush-hush-go");
  });

  test("lists an API that publishes no reports, with its SDK under it", () => {
    const unreported = directoryRows({
      pages: [],
      apis: [{ ...apis[0], reports: undefined }],
      others: [],
    });
    const api = unreported.find((row) => row.name === "Hush-Hush");
    expect(api).toMatchObject({ lighthouse: undefined, testsHref: undefined, raw: [] });
    expect(api?.sdks.map((sdk) => sdk.name)).toEqual(["hush-hush-go"]);
  });

  test("lists an SDK that publishes no reports, with its badges and licence", () => {
    const [sdk] = apis[0].sdks;
    const bare = directoryRows({
      pages: [],
      apis: [{ ...apis[0], sdks: [{ ...sdk, reports: undefined }] }],
      others: [],
    });
    const sdks = bare.find((row) => row.name === "Hush-Hush")?.sdks ?? [];
    expect(sdks).toHaveLength(1);
    expect(sdks[0]).toMatchObject({
      name: "hush-hush-go",
      kind: "SDK",
      license: "MIT",
      coverage: undefined,
      raw: [],
    });
    expect(sdks[0].badges).toHaveLength(1);
  });

  test("lists a repo that publishes no reports, with its badges and no report links", () => {
    expect(byName("bun-with-git")).toMatchObject({
      kind: "Other",
      license: "MIT",
      lighthouse: undefined,
      testsHref: undefined,
      coverage: undefined,
      raw: [],
    });
    expect(byName("bun-with-git")?.badges).toHaveLength(2);
  });

  test("lists each repo once", () => {
    expect(new Set(rows.map((row) => row.name)).size).toBe(rows.length);
  });

  test("maps kinds onto API, SDK, Scaffold and Other", () => {
    expect(flatten(rows).map((row) => row.kind)).toEqual([
      "Other",
      "Other",
      "API",
      "SDK",
      "Scaffold",
    ]);
  });

  test("sends the Lighthouse pill to the repo's audited pages", () => {
    expect(byName("Hush-Hush")?.lighthouse).toBe("/reports/Hush-Hush/lighthouse/");
  });

  test("leaves out a report link for a report a repo doesn't publish", () => {
    const row = byName("hush-hush-go");
    expect(row?.lighthouse).toBeUndefined();
    expect(row?.testsHref).toBeUndefined();
  });

  test("links the tests straight to the runner's HTML report", () => {
    const html = directoryRows({
      pages: [],
      apis: [
        {
          ...apis[0],
          reports: { tests: "https://apis.ryankes.eu/Hush-Hush/reports/tests/index.html" },
        },
      ],
      others: [],
      tests: { "Hush-Hush": { tests: 363, failed: 0, errors: 0, skipped: 0, time: 1 } },
    });
    const row = html.find((r) => r.name === "Hush-Hush");
    expect(row?.testsHref).toBe("https://apis.ryankes.eu/Hush-Hush/reports/tests/index.html");
    expect(row?.testTotals).toEqual({ tests: 363, failed: 0, errors: 0, skipped: 0, time: 1 });
  });

  test("links the tests to the per-suite page when a repo has several JUnit files and no HTML", () => {
    const suites = directoryRows({
      pages: [],
      apis: [
        { ...apis[0], reports: { tests: "https://apis.ryankes.eu/Hush-Hush/reports/tests/" } },
      ],
      others: [],
      junit: {
        "Hush-Hush": ["https://x.test/a.xml", "https://x.test/b.xml"],
      },
    });
    expect(suites.find((r) => r.name === "Hush-Hush")?.testsHref).toBe("/reports/Hush-Hush/tests/");
  });

  test("has no tests link for one JUnit file, which is only a raw file", () => {
    expect(byName("Hush-Hush")?.testsHref).toBeUndefined();
  });

  test("links the coverage bar to the HTML coverage report", () => {
    expect(byName("Hush-Hush")?.coverage).toBe(
      "https://apis.ryankes.eu/Hush-Hush/reports/coverage/",
    );
  });

  test("lists the raw files with a line on each format", () => {
    const raw = byName("Hush-Hush")?.raw ?? [];
    expect(raw.map(({ label, href }) => ({ label, href }))).toEqual([
      { label: "junit.xml", href: "https://apis.ryankes.eu/Hush-Hush/reports/tests/junit.xml" },
      {
        label: "coverage.xml",
        href: "https://apis.ryankes.eu/Hush-Hush/reports/coverage/coverage.xml",
      },
    ]);
    expect(raw.map((file) => file.format.name)).toEqual(["JUnit XML", "Cobertura"]);
    expect(raw[0].format.what).toContain("JUnit");
  });

  test("carries an API's spec and docs, and an SDK's docs", () => {
    expect(byName("Hush-Hush")).toMatchObject({
      spec: "https://example.test/openapi.yaml",
      docs: "https://example.test/docs",
    });
    expect(byName("hush-hush-go")?.docs).toBe("https://example.test/go");
    expect(byName("scaffold-go-api")?.spec).toBeUndefined();
  });

  test("generated docs win over a repo's own docs link", () => {
    const withDocs = directoryRows({
      pages: ["/src/pages/index.astro"],
      apis,
      others,
      docsPages: { "Hush-Hush": true, "scaffold-go-api": true },
    });
    const find = (name: string) => flatten(withDocs).find((row) => row.name === name);
    expect(find("Hush-Hush")?.docs).toBe("/docs/Hush-Hush/");
    expect(find("scaffold-go-api")?.docs).toBe("/docs/scaffold-go-api/");
    expect(find("hush-hush-go")?.docs).toBe("https://example.test/go");
  });

  test("carries the docs link of a repo that isn't an API or SDK", () => {
    expect(byName("scaffold-go-api")?.docs).toBe("https://example.test/scaffold-docs");
  });

  test("carries a repo's component catalogue only when its entry names one", () => {
    expect(byName("Hush-Hush")?.storybook).toBe("https://example.test/storybook/hush/");
    expect(byName("hush-hush-go")?.storybook).toBeUndefined();
    expect(byName("scaffold-go-api")?.storybook).toBeUndefined();
  });

  test("carries a repo's public site only when its entry names one", () => {
    const sited = flatten(
      directoryRows({
        pages: [],
        apis: [],
        others: [{ ...others[0]!, site: "https://scaffold.example.test/" }, others[1]!],
      }),
    );
    expect(sited.find((r) => r.name === "scaffold-go-api")?.site).toBe(
      "https://scaffold.example.test/",
    );
    expect(sited.find((r) => r.name === "bun-with-git")?.site).toBeUndefined();
  });

  test("links this site's own Lighthouse page and its Playwright report", () => {
    expect(byName("alrayyes.github.io")).toMatchObject({
      lighthouse: "/reports/alrayyes.github.io/lighthouse/",
      testsHref: "/reports/tests/playwright/index.html",
    });
  });
});

describe("Lighthouse scores", () => {
  const rows = flatten(
    directoryRows({
      pages: [],
      apis,
      others,
      lighthouseScores: { "Hush-Hush": { performance: 91 } },
    }),
  );

  test("carries a repo's scores from the snapshot, and none without one", () => {
    expect(rows.find((row) => row.name === "Hush-Hush")?.lighthouseScores).toEqual({
      performance: 91,
    });
    expect(rows.find((row) => row.name === "hush-hush-go")?.lighthouseScores).toBeUndefined();
  });
});

describe("a repo with one Lighthouse page", () => {
  const rows = flatten(
    directoryRows({
      pages: [],
      apis,
      others,
      lighthousePages: {
        "Hush-Hush": ["https://apis.ryankes.eu/Hush-Hush/reports/lighthouse/503.report.html"],
      },
    }),
  );

  test("links the pill straight to that page's report", () => {
    expect(rows.find((row) => row.name === "Hush-Hush")?.lighthouse).toBe(
      "https://apis.ryankes.eu/Hush-Hush/reports/lighthouse/503.report.html",
    );
  });

  test("keeps the table page for a repo with two pages or none listed", () => {
    const two = flatten(
      directoryRows({
        pages: [],
        apis,
        others,
        lighthousePages: {
          "Hush-Hush": ["https://x.test/a.report.html", "https://x.test/b.report.html"],
        },
      }),
    );
    expect(two.find((row) => row.name === "Hush-Hush")?.lighthouse).toBe(
      "/reports/Hush-Hush/lighthouse/",
    );
  });
});

describe("coverage percent", () => {
  const rows = flatten(
    directoryRows({
      pages: [],
      apis,
      others,
      coveragePercent: { "Hush-Hush": 87 },
    }),
  );

  test("carries a repo's line coverage from the snapshot, and none without one", () => {
    expect(rows.find((row) => row.name === "Hush-Hush")?.coveragePercent).toBe(87);
    expect(rows.find((row) => row.name === "hush-hush-go")?.coveragePercent).toBeUndefined();
  });
});

describe("lowest Lighthouse score", () => {
  test("is the lowest score with its category, and none without scores", () => {
    expect(lowestScore({ performance: 91, seo: 64, accessibility: 100 })).toEqual({
      category: "seo",
      score: 64,
    });
    expect(lowestScore({})).toBeUndefined();
    expect(lowestScore(undefined)).toBeUndefined();
  });

  test("ignores categories outside Lighthouse's four standard ones", () => {
    expect(lowestScore({ performance: 100, "agentic-browsing": 40 })).toEqual({
      category: "performance",
      score: 100,
    });
    expect(lowestScore({ "agentic-browsing": 40 })).toBeUndefined();
  });

  test("takes the first category on a tie, in Lighthouse's own order", () => {
    expect(lowestScore({ seo: 70, performance: 70 })).toEqual({
      category: "performance",
      score: 70,
    });
  });
});

describe("CI status", () => {
  const withStatus = directoryRows({
    pages: [],
    apis,
    others,
    ciStatus: { "Hush-Hush": "failing", "hush-hush-go": "passing", "bun-with-git": "passing" },
  });
  const status = (name: string) => flatten(withStatus).find((row) => row.name === name)?.ciStatus;

  test("carries each repo's status from the snapshot, and unknown without one", () => {
    expect(status("Hush-Hush")).toBe("failing");
    expect(status("bun-with-git")).toBe("passing");
    expect(status("scaffold-go-api")).toBe("unknown");
    expect(byName("Hush-Hush")?.ciStatus).toBe("unknown");
  });

  test("filters by passing or failing, and combines with the other filters", () => {
    const names = (options: Parameters<typeof filterRows>[3], text = "") =>
      filterRows(flatten(withStatus), text, "All", options).map((row) => row.name);
    expect(names({ ci: "Passing" })).toEqual(["bun-with-git", "hush-hush-go"]);
    expect(names({ ci: "Failing" })).toEqual(["Hush-Hush"]);
    expect(names({ ci: "Passing", license: "MIT" })).toEqual(["bun-with-git", "hush-hush-go"]);
    expect(names({ ci: "Failing" }, "go")).toEqual([]);
  });
});

describe("badges and licence", () => {
  test("carries a repo's badges in order, and its licence", () => {
    expect(byName("Hush-Hush")?.badges.map((b) => b.kind)).toEqual(["ci", "license"]);
    expect(byName("Hush-Hush")?.license).toBe("GPL-3.0");
    expect(byName("hush-hush-go")?.license).toBe("MIT");
  });

  test("takes this site's badges from its own entry in the repos list", () => {
    expect(byName("alrayyes.github.io")).toMatchObject({ license: "GPL-3.0-or-later" });
    expect(byName("alrayyes.github.io")?.badges).toHaveLength(1);
  });

  test("lists each licence once, A to Z, for the licence filter", () => {
    expect(licences(flatten(rows))).toEqual(["GPL-3.0", "GPL-3.0-or-later", "MIT", "Unlicensed"]);
  });
});

describe("filterRows", () => {
  test("matches the name as a case-insensitive substring", () => {
    expect(filterRows(flatten(rows), "HUSH", "All").map((row) => row.name)).toEqual([
      "Hush-Hush",
      "hush-hush-go",
    ]);
  });

  test("narrows by kind, and combines with the text", () => {
    expect(filterRows(flatten(rows), "", "SDK").map((row) => row.name)).toEqual(["hush-hush-go"]);
    expect(filterRows(flatten(rows), "scaffold", "SDK")).toEqual([]);
  });

  test("offers only Any, Passing and Failing for CI", () => {
    expect(CI_FILTERS).toEqual(["Any", "Passing", "Failing"]);
  });

  test("filters by licence, and combines with text, kind and CI", () => {
    const run = (text: string, kind: "All" | "SDK", options: Parameters<typeof filterRows>[3]) =>
      filterRows(flatten(rows), text, kind, options).map((row) => row.name);
    expect(run("", "All", { license: "MIT" })).toEqual(["bun-with-git", "hush-hush-go"]);
    expect(run("", "All", { license: "Any" })).toHaveLength(5);
    expect(run("", "SDK", { license: "GPL-3.0" })).toEqual([]);
    expect(run("hush", "All", { license: "GPL-3.0" })).toEqual(["Hush-Hush"]);
  });

  test("ignores surrounding whitespace and returns everything for an empty filter", () => {
    expect(filterRows(flatten(rows), "  ", "All")).toEqual(flatten(rows));
  });
});

const EXTRA: OtherRepo[] = [
  {
    name: "washy-washy-web",
    kind: "Site",
    repo: "https://github.com/alrayyes/washy-washy-web",
    reports: {},
    license: "MIT",
    badges: [],
    group: "washy-washy",
  },
  {
    name: "washy-washy-cli",
    kind: "CLI",
    repo: "https://github.com/alrayyes/washy-washy-cli",
    reports: {},
    license: "MIT",
    badges: [],
    group: "washy-washy",
  },
  {
    name: "washy-washy-lookalike",
    kind: "CLI",
    repo: "https://github.com/alrayyes/washy-washy-lookalike",
    reports: {},
    license: "MIT",
    badges: [],
  },
];

describe("groupId", () => {
  test("is the type and the lower-cased title, with runs of other characters as one dash", () => {
    expect(groupId({ type: "api", title: "Hush-Hush" })).toBe("group-api-hush-hush");
    expect(groupId({ type: "other", title: "Everything else" })).toBe(
      "group-other-everything-else",
    );
  });
});

describe("directorySections", () => {
  const grouped = directoryRows({
    pages: [],
    apis,
    others: [
      ...others.map((repo) =>
        repo.name === "scaffold-go-api" ? { ...repo, group: "scaffolds" } : repo,
      ),
      ...EXTRA,
    ],
  });
  const sections = directorySections(grouped, groups);
  const summary = sections.map((s) => [s.type, s.title, s.rows.map((row) => row.name)]);

  test("puts API families first, then the declared groups in file order, then everything else", () => {
    expect(summary).toEqual([
      ["api", "Hush-Hush", ["Hush-Hush"]],
      ["product", "washy-washy", ["washy-washy-cli", "washy-washy-web"]],
      ["scaffolds", "Scaffolds", ["scaffold-go-api"]],
      ["other", "Everything else", ["alrayyes.github.io", "bun-with-git", "washy-washy-lookalike"]],
    ]);
  });

  test("groups by the declaration alone, so a similar name without one stays in everything else", () => {
    const other = sections.find((s) => s.type === "other");
    expect(other?.rows.map((row) => row.name)).toContain("washy-washy-lookalike");
  });

  test("carries the group's description", () => {
    expect(sections.find((s) => s.type === "scaffolds")?.description).toBe("Starter templates.");
  });

  test("leaves out a group with no row, and an API with no SDKs joins everything else", () => {
    const bare = directoryRows({ pages: [], apis: [{ ...apis[0], sdks: [] }], others: [] });
    expect(directorySections(bare, groups).map((s) => s.type)).toEqual(["other"]);
  });

  describe("an api group", () => {
    const apiGroups: RepoGroup[] = [{ id: "hush-hush", title: "hush-hush", type: "api" }];
    const build = (apiGroup?: string) =>
      directorySections(
        directoryRows({
          pages: [],
          apis: [{ ...apis[0], group: apiGroup }],
          others: [
            {
              ...others[0],
              name: "hush-hush-cli",
              repo: "https://github.com/alrayyes/hush-hush-cli",
              group: "hush-hush",
            },
            others[1],
          ],
        }),
        apiGroups,
      );

    test("is one card: the API with its SDKs, then the repos that joined it", () => {
      const [card] = build("hush-hush");
      expect(card).toMatchObject({ type: "api", title: "hush-hush" });
      expect(card.rows.map((row) => row.name)).toEqual(["Hush-Hush", "hush-hush-cli"]);
      expect(card.rows[0].sdks.map((sdk) => sdk.name)).toEqual(["hush-hush-go"]);
    });

    test("leaves no second card for the repos that joined it", () => {
      expect(build("hush-hush").map((s) => s.type)).toEqual(["api", "other"]);
    });

    test("an API that names no group keeps a card of its own", () => {
      const [card] = build();
      expect(card).toMatchObject({ type: "api", title: "Hush-Hush" });
      expect(card.rows.map((row) => row.name)).toEqual(["Hush-Hush"]);
    });
  });
});

describe("directoryStats", () => {
  const withStatus = directoryRows({
    pages: [],
    apis,
    others,
    ciStatus: { "Hush-Hush": "failing", "hush-hush-go": "passing", "bun-with-git": "passing" },
  });

  test("counts every repo, SDKs included, the APIs and the SDKs", () => {
    expect(directoryStats(withStatus)).toMatchObject({ repos: 5, apis: 1, sdks: 1 });
  });

  test("counts the repos whose newest CI run passed", () => {
    expect(directoryStats(withStatus).passing).toBe(2);
  });

  test("counts nothing as passing without a snapshot", () => {
    expect(directoryStats(rows).passing).toBe(0);
  });
});

describe("licenceLabel", () => {
  test("shows a licence as it is and an unlicensed repo as No licence", () => {
    expect(licenceLabel("MIT")).toBe("MIT");
    expect(licenceLabel("GPL-3.0-or-later")).toBe("GPL-3.0-or-later");
    expect(licenceLabel("Unlicensed")).toBe("No licence");
  });
});

test("is green with the count when nothing failed", () => {
  expect(testsPill({ tests: 363, failed: 0, errors: 0 }, "x")).toEqual({
    band: "green",
    label: "✓ 363",
    description: "363 tests in x, all passing",
  });
});

test("is red and counts errors with failures", () => {
  expect(testsPill({ tests: 40, failed: 2, errors: 1 }, "x")).toEqual({
    band: "red",
    label: "3 failed",
    description: "3 failed of 40 tests in x",
  });
});
