import { describe, expect, test } from "bun:test";
import {
  coverageGenerator,
  coverageReport,
  directory,
  filesOf,
  rawFiles,
  testReport,
  testsSummary,
} from "./repoReportPage";
import type { RepoSection } from "./reportsIndex";

const section: RepoSection = {
  name: "svc",
  kind: "API",
  repo: "https://github.com/alrayyes/svc",
  files: [
    {
      group: "Tests",
      label: "unit.xml",
      format: "JUnit XML",
      href: "https://x.test/svc/reports/tests/unit.xml",
    },
    {
      group: "Coverage",
      label: "HTML view",
      format: "HTML",
      href: "https://x.test/svc/reports/coverage/",
    },
  ],
};

describe("filesOf", () => {
  test("returns the files of one group", () => {
    expect(filesOf(section, "Tests").map((file) => file.label)).toEqual(["unit.xml"]);
    expect(filesOf(section, "Lighthouse")).toEqual([]);
  });
});

describe("directory", () => {
  test("is the directory of the group's first file, whether it names a file or a directory", () => {
    expect(directory(section, "Tests")).toBe("https://x.test/svc/reports/tests/");
    expect(directory(section, "Coverage")).toBe("https://x.test/svc/reports/coverage/");
  });

  test("is undefined when the repo publishes nothing in that group", () => {
    expect(directory(section, "Lighthouse")).toBeUndefined();
  });
});

const file = (
  group: "Tests" | "Coverage" | "Lighthouse",
  label: string,
  format: "HTML" | "XML" | "JUnit XML" | "LCOV",
  href: string,
) => ({ group, label, format, href });

const withFiles = (files: RepoSection["files"]): RepoSection => ({ ...section, files });

describe("testReport", () => {
  test("opens the runner's HTML report when the repo publishes one", () => {
    const report = withFiles([
      file("Tests", "Test results", "HTML", "https://x.test/svc/reports/tests/index.html"),
      file("Tests", "unit.xml", "JUnit XML", "https://x.test/svc/reports/tests/unit.xml"),
    ]);
    expect(testReport(report)).toEqual({
      kind: "report",
      label: "Open test report",
      href: "https://x.test/svc/reports/tests/index.html",
    });
  });

  test("a link to a folder of JUnit files is not a report", () => {
    const folder = withFiles([
      file("Tests", "Test results", "HTML", "https://x.test/svc/reports/tests/"),
      file("Tests", "unit.xml", "JUnit XML", "https://x.test/svc/reports/tests/unit.xml"),
    ]);
    expect(testReport(folder)).toBeUndefined();
  });

  test("links the per-suite page where there is no HTML report and more than one JUnit file", () => {
    const suites = withFiles([
      file("Tests", "a.xml", "JUnit XML", "https://x.test/a.xml"),
      file("Tests", "b.xml", "JUnit XML", "https://x.test/b.xml"),
    ]);
    expect(testReport(suites, "svc")).toEqual({
      kind: "suites",
      label: "Results per test suite",
      href: "/reports/svc/tests/",
    });
  });

  test("has no button for one JUnit file, or for none", () => {
    expect(testReport(section)).toBeUndefined();
    expect(testReport(withFiles([]))).toBeUndefined();
  });
});

describe("rawFiles", () => {
  test("lists every file that isn't an HTML report, each with a line on its format", () => {
    const raw = rawFiles(
      withFiles([
        file("Tests", "Test results", "HTML", "https://x.test/tests/"),
        file("Tests", "unit.xml", "JUnit XML", "https://x.test/tests/unit.xml"),
        file("Coverage", "coverage.xml", "XML", "https://x.test/coverage/coverage.xml"),
        file("Coverage", "lcov.info", "LCOV", "https://x.test/coverage/lcov.info"),
      ]),
    );
    expect(raw.map((entry) => [entry.label, entry.format.name])).toEqual([
      ["unit.xml", "JUnit XML"],
      ["coverage.xml", "Cobertura"],
      ["lcov.info", "LCOV"],
    ]);
    expect(raw[2]?.format.href).toBe("https://github.com/linux-test-project/lcov");
    expect(raw[0]?.format.what).toContain("JUnit");
  });

  test("is empty when the repo publishes only HTML", () => {
    expect(
      rawFiles(withFiles([file("Lighthouse", "Lighthouse", "HTML", "https://x.test/")])),
    ).toEqual([]);
  });
});

describe("coverageGenerator", () => {
  test("names the tool and links its docs", () => {
    expect(coverageGenerator("go")).toEqual({
      name: "go tool cover",
      href: "https://go.dev/blog/cover",
    });
    expect(coverageGenerator("phpunit")?.name).toBe("PHPUnit");
  });

  test("is undefined when the catalogue names no tool", () => {
    expect(coverageGenerator(undefined)).toBeUndefined();
  });
});

describe("testsSummary", () => {
  test("says all passing, with a thousands separator and the time", () => {
    expect(testsSummary({ tests: 1091, failed: 0, errors: 0, skipped: 0, time: 70.3 })).toEqual({
      count: "1,091",
      text: "tests, all passing, in 70.3 s",
    });
  });

  test("counts failures and errors, and skips", () => {
    expect(testsSummary({ tests: 10, failed: 2, errors: 1, skipped: 3, time: 1 })?.text).toBe(
      "tests, 2 failed, 1 error, 3 skipped, in 1 s",
    );
  });

  test("says one error in the singular", () => {
    expect(testsSummary({ tests: 5, failed: 0, errors: 1, skipped: 0, time: 0 })?.text).toBe(
      "tests, 0 failed, 1 error",
    );
  });

  test("leaves the time out when the data has none", () => {
    expect(testsSummary({ tests: 2, failed: 0, errors: 0, skipped: 0, time: 0 })?.text).toBe(
      "tests, all passing",
    );
  });

  test("is undefined when no test ran", () => {
    expect(testsSummary({ tests: 0, failed: 0, errors: 0, skipped: 0, time: 0 })).toBeUndefined();
    expect(testsSummary(undefined)).toBeUndefined();
  });
});

describe("coverageReport", () => {
  test("is the HTML coverage report's URL, not the raw file's", () => {
    const report = withFiles([
      file("Coverage", "coverage.xml", "XML", "https://x.test/coverage/coverage.xml"),
      file("Coverage", "HTML view", "HTML", "https://x.test/coverage/"),
    ]);
    expect(coverageReport(report)).toBe("https://x.test/coverage/");
    expect(coverageReport(withFiles([]))).toBeUndefined();
  });
});
