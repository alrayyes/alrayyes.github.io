import { describe, expect, test } from "bun:test";
import { buildTests, junitTotals, xmlLinks } from "./tests-repos";

describe("junitTotals", () => {
  test("reads the root's totals when it has them", () => {
    const xml = `<?xml version="1.0"?><testsuites tests="5" failures="1" errors="2" skipped="1" time="1.5"><testsuite name="a"/></testsuites>`;
    expect(junitTotals(xml)).toEqual({ tests: 5, failed: 1, errors: 2, skipped: 1, time: 1.5 });
  });

  test("counts the cases when the root carries no totals, as the page's junitSummary does", () => {
    const xml = `<testsuite name="bats">
      <testcase name="a" time="0.25"/>
      <testcase name="b" time="0.5"><failure message="x"/></testcase>
      <testcase name="c" time="0.25"><skipped/></testcase>
      <testcase name="d"><error/></testcase>
    </testsuite>`;
    expect(junitTotals(xml)).toEqual({ tests: 4, failed: 1, errors: 1, skipped: 1, time: 1 });
  });

  test("is nothing for text that isn't JUnit", () => {
    expect(junitTotals("<html></html>")).toBeUndefined();
    expect(junitTotals("nope")).toBeUndefined();
  });
});

describe("xmlLinks", () => {
  test("lists the .xml files a folder index links, resolved against the folder", () => {
    const html = `<a href="unit.xml">u</a> <a href="e2e.xml">e</a> <a href="index.html">i</a> <a href="unit.xml">again</a>`;
    expect(xmlLinks(html, "https://apis.ryankes.eu/r/reports/tests/")).toEqual([
      "https://apis.ryankes.eu/r/reports/tests/unit.xml",
      "https://apis.ryankes.eu/r/reports/tests/e2e.xml",
    ]);
  });
});

describe("buildTests", () => {
  const dir = "https://apis.ryankes.eu/a/reports/tests/";
  const one = (tests: number, time = 0) =>
    `<testsuite tests="${tests}" failures="0" errors="0" skipped="0" time="${time}"/>`;
  const served =
    (pages: Record<string, string>) =>
    async (url: string): Promise<string> => {
      if (!(url in pages)) throw new Error(`404 ${url}`);
      return pages[url] as string;
    };

  test("sums every JUnit file in a tests folder and lists them", async () => {
    const snapshot = await buildTests({
      entries: [{ name: "a", tests: dir }],
      fetchText: served({
        [dir]: `<a href="unit.xml">u</a><a href="e2e.xml">e</a>`,
        [`${dir}unit.xml`]: one(3, 1.26),
        [`${dir}e2e.xml`]: one(4, 2.1),
      }),
    });
    expect(snapshot).toEqual({
      repos: {
        a: {
          tests: 7,
          failed: 0,
          errors: 0,
          skipped: 0,
          time: 3.4,
          files: [`${dir}unit.xml`, `${dir}e2e.xml`],
        },
      },
    });
  });

  test("reads a tests link that names one file directly", async () => {
    const file = "https://apis.ryankes.eu/b/reports/tests/unit.xml";
    const snapshot = await buildTests({
      entries: [{ name: "b", tests: file }],
      fetchText: served({ [file]: one(2) }),
    });
    expect(snapshot?.repos.b).toEqual({
      tests: 2,
      failed: 0,
      errors: 0,
      skipped: 0,
      time: 0,
      files: [file],
    });
  });

  test("reads the JUnit files an entry lists and never fetches the folder's index", async () => {
    const files = [`${dir}unit.xml`, `${dir}e2e.xml`];
    const snapshot = await buildTests({
      entries: [{ name: "a", tests: dir, testsXml: files }],
      fetchText: served({ [files[0] as string]: one(3), [files[1] as string]: one(4) }),
    });
    expect(snapshot?.repos.a).toMatchObject({ tests: 7, files });
  });

  test("an entry with an empty testsXml falls back to the folder", async () => {
    const snapshot = await buildTests({
      entries: [{ name: "a", tests: dir, testsXml: [] }],
      fetchText: served({ [dir]: `<a href="unit.xml">u</a>`, [`${dir}unit.xml`]: one(2) }),
    });
    expect(snapshot?.repos.a).toMatchObject({ tests: 2, files: [`${dir}unit.xml`] });
  });

  test("keeps a repo's previous value when its lookup fails", async () => {
    const previous = {
      repos: {
        a: { tests: 9, failed: 0, errors: 0, skipped: 0, time: 0, files: [`${dir}unit.xml`] },
      },
    };
    const file = "https://apis.ryankes.eu/b/reports/tests/unit.xml";
    const snapshot = await buildTests({
      entries: [
        { name: "a", tests: dir },
        { name: "b", tests: file },
      ],
      fetchText: served({ [file]: one(1) }),
      previous,
    });
    expect(snapshot?.repos.a).toEqual(previous.repos.a);
    expect(snapshot?.repos.b?.tests).toBe(1);
  });

  test("writes nothing when every lookup fails", async () => {
    expect(
      await buildTests({ entries: [{ name: "a", tests: dir }], fetchText: served({}) }),
    ).toBeNull();
  });

  test("gives a repo whose files hold no JUnit no value", async () => {
    const snapshot = await buildTests({
      entries: [
        { name: "a", tests: dir },
        { name: "b", tests: "https://apis.ryankes.eu/b/reports/tests/unit.xml" },
      ],
      fetchText: served({
        [dir]: `<a href="x.xml">x</a>`,
        [`${dir}x.xml`]: "<html/>",
        "https://apis.ryankes.eu/b/reports/tests/unit.xml": one(1),
      }),
    });
    expect(Object.keys(snapshot?.repos ?? {})).toEqual(["b"]);
  });
});
