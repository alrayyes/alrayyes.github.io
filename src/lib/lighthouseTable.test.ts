import { describe, expect, test } from "bun:test";
import { lighthouseTable } from "./lighthouseTable";

const page = (path: string, scores: Record<string, number>) => ({
  page: path,
  html: `${path.slice(1) || "home"}.report.html`,
  json: `${path.slice(1) || "home"}.report.json`,
  scores,
});

describe("lighthouseTable", () => {
  test("sorts the worst page first and breaks a tie by path", () => {
    const table = lighthouseTable(
      [
        page("/b", { performance: 90 }),
        page("/a", { performance: 90 }),
        page("/c", { performance: 40 }),
      ],
      "https://x.test/r/",
    );
    expect(table.rows.map((row) => row.page)).toEqual(["/c", "/a", "/b"]);
  });

  test("has a column for each category any page has, in Lighthouse's order", () => {
    const table = lighthouseTable(
      [page("/a", { seo: 100 }), page("/b", { "best-practices": 90, performance: 80 })],
      "https://x.test/r/",
    );
    expect(table.categories.map((c) => c.label)).toEqual(["Performance", "Best practices", "SEO"]);
  });

  test("the summary row is the rounded mean of each category", () => {
    const table = lighthouseTable(
      [page("/a", { performance: 96 }), page("/b", { performance: 91 })],
      "https://x.test/r/",
    );
    expect(table.average.performance).toBe(94);
  });

  test("a missing score is left out of the mean and its cell is empty", () => {
    const table = lighthouseTable(
      [page("/a", { performance: 80, seo: 100 }), page("/b", { performance: 60 })],
      "https://x.test/r/",
    );
    expect(table.average).toEqual({ performance: 70, seo: 100 });
    const b = table.rows.find((row) => row.page === "/b");
    expect(b?.cells.map((cell) => cell.score)).toEqual([60, null]);
    expect(b?.cells[1]?.band).toBeUndefined();
  });

  test("a page with no scores sorts by what it has and never divides by zero", () => {
    const table = lighthouseTable(
      [page("/none", {}), page("/a", { performance: 50 })],
      "https://x.test/r/",
    );
    expect(table.rows.map((row) => row.page)).toEqual(["/a", "/none"]);
    expect(Object.values(table.average).every(Number.isFinite)).toBe(true);
    expect(lighthouseTable([], "https://x.test/r/").categories).toEqual([]);
  });

  test("a cell carries its band as a word as well as a colour", () => {
    const table = lighthouseTable([page("/a", { performance: 83 })], "https://x.test/r/");
    expect(table.rows[0]?.cells[0]).toEqual({
      score: 83,
      band: "amber",
      word: "Needs improvement",
    });
  });

  test("links each page's HTML report and JSON file inside the directory", () => {
    const table = lighthouseTable([page("/login", { seo: 1 })], "https://x.test/r/");
    expect(table.rows[0]?.html).toBe("https://x.test/r/login.report.html");
    expect(table.rows[0]?.json).toBe("https://x.test/r/login.report.json");
  });
});
