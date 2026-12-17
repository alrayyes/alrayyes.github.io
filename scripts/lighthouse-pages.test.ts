import { describe, expect, test } from "bun:test";
import { buildPages, pagesFromManifest } from "./lighthouse-pages";

const dir = "https://apis.ryankes.eu/a/reports/lighthouse/";
const run = (path: string, name: string, representative = true) => ({
  url: `http://localhost:8080${path}`,
  isRepresentativeRun: representative,
  htmlPath: `/tmp/runner/${name}.report.html`,
  jsonPath: `/tmp/runner/${name}.report.json`,
});
const report = (scores: Record<string, number | null>) => ({
  categories: Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, { score: v }])),
});
const served =
  (pages: Record<string, unknown>) =>
  async (url: string): Promise<string> => {
    if (!(url in pages)) throw new Error(`404 ${url}`);
    return JSON.stringify(pages[url]);
  };

describe("pagesFromManifest", () => {
  test("is one entry per page, from its representative run only", () => {
    const manifest = [
      run("/", "home-1", false),
      run("/", "home-2"),
      run("/", "home-3", false),
      run("/login.html", "login"),
    ];
    expect(pagesFromManifest(manifest).map((p) => [p.page, p.html, p.json])).toEqual([
      ["/", "home-2.report.html", "home-2.report.json"],
      ["/login.html", "login.report.html", "login.report.json"],
    ]);
  });

  test("takes the first run of a page that has no representative one", () => {
    const manifest = [run("/x", "x1", false), run("/x", "x2", false)];
    expect(pagesFromManifest(manifest).map((p) => p.html)).toEqual(["x1.report.html"]);
  });
});

describe("buildPages", () => {
  const manifest = [run("/", "home"), run("/b", "b")];
  const pages = {
    [`${dir}manifest.json`]: manifest,
    [`${dir}home.report.json`]: report({ performance: 0.97, seo: 0.9 }),
    [`${dir}b.report.json`]: report({ performance: 0.5, seo: null }),
  };

  test("gives each page its whole-percent scores and report path; a missing category is absent", async () => {
    const snapshot = await buildPages({
      entries: [{ name: "a", lighthouse: dir }],
      fetchText: served(pages),
    });
    expect(snapshot).toEqual({
      repos: {
        a: [
          {
            page: "/",
            html: "home.report.html",
            json: "home.report.json",
            scores: { performance: 97, seo: 90 },
          },
          {
            page: "/b",
            html: "b.report.html",
            json: "b.report.json",
            scores: { performance: 50 },
          },
        ],
      },
    });
  });

  test("keeps a page with no scores at all, with empty scores and no NaN", async () => {
    const snapshot = await buildPages({
      entries: [{ name: "a", lighthouse: dir }],
      fetchText: served({
        [`${dir}manifest.json`]: [run("/", "home")],
        [`${dir}home.report.json`]: report({ performance: null }),
      }),
    });
    expect(snapshot?.repos.a).toEqual([
      { page: "/", html: "home.report.html", json: "home.report.json", scores: {} },
    ]);
  });

  test("keeps a repo's previous rows when its lookup fails", async () => {
    const previous = {
      repos: {
        b: [{ page: "/", html: "old.report.html", json: "old.report.json", scores: { seo: 1 } }],
      },
    };
    const snapshot = await buildPages({
      entries: [
        { name: "a", lighthouse: dir },
        { name: "b", lighthouse: "https://apis.ryankes.eu/b/reports/lighthouse/" },
      ],
      fetchText: served(pages),
      previous,
    });
    expect(snapshot?.repos.b).toEqual(previous.repos.b);
    expect(snapshot?.repos.a).toHaveLength(2);
  });

  test("leaves the file alone when every lookup fails", async () => {
    expect(
      await buildPages({ entries: [{ name: "a", lighthouse: dir }], fetchText: served({}) }),
    ).toBeNull();
  });

  test("a link to one report page stands for the directory it sits in", async () => {
    const snapshot = await buildPages({
      entries: [{ name: "a", lighthouse: `${dir}home.report.html` }],
      fetchText: served(pages),
    });
    expect(snapshot?.repos.a).toHaveLength(2);
  });
});
