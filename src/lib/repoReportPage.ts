// What a repo's report pages share: which of its files belong to one group,
// and which directory those files live in.

import { directoryOf } from "./reportDirectory";
import type { ReportFile, RepoSection } from "./reportsIndex";

export const filesOf = (section: RepoSection, group: ReportFile["group"]) =>
  section.files.filter((file) => file.group === group);

// The first file is a file or a directory link depending on the repo; either
// way its directory is where the repo's index page for the group lives.
export function directory(section: RepoSection, group: ReportFile["group"]) {
  const first = filesOf(section, group)[0];
  return first ? directoryOf(first.href) : undefined;
}

export interface TestReportAction {
  kind: "report" | "suites";
  label: string;
  href: string;
}

// The one button the Tests card gets. A runner's own HTML report comes first;
// it is a link to an .html page. A link to a folder is only the index of
// the JUnit files the pipeline wrote, so it doesn't count. Without one,
// a repo with several JUnit files links the page that reads them one by one. With one file or none there is nothing to open.
export function testReport(
  section: RepoSection,
  name = section.name,
): TestReportAction | undefined {
  const tests = filesOf(section, "Tests");
  const html = tests.find((file) => file.format === "HTML" && file.href.endsWith(".html"));
  if (html) return { kind: "report", label: "Open test report", href: html.href };
  if (tests.filter((file) => file.format === "JUnit XML").length > 1) {
    return { kind: "suites", label: "Results per test suite", href: `/reports/${name}/tests/` };
  }
  return undefined;
}

export interface RawFormat {
  what: string;
  name: string;
  href: string;
}

const RAW_FORMATS: Record<Exclude<ReportFile["format"], "HTML">, RawFormat> = {
  "JUnit XML": {
    what: "Test results in the JUnit XML format that CI servers and test dashboards read.",
    name: "JUnit XML",
    href: "https://github.com/testmoapp/junitxml",
  },
  XML: {
    what: "Line coverage in the Cobertura XML format that Codecov and most CI servers read.",
    name: "Cobertura",
    href: "https://cobertura.github.io/cobertura/",
  },
  LCOV: {
    what: "Line coverage in the LCOV tracefile format that genhtml and editor plugins read.",
    name: "LCOV",
    href: "https://github.com/linux-test-project/lcov",
  },
};

export interface RawFile {
  label: string;
  href: string;
  format: RawFormat;
}

// Every file that isn't an HTML report, one entry each, with a line on its format.
export function rawFiles(section: RepoSection): RawFile[] {
  return section.files.flatMap((file) =>
    file.format === "HTML"
      ? []
      : [{ label: file.label, href: file.href, format: RAW_FORMATS[file.format] }],
  );
}

// The HTML coverage report's URL, if the repo publishes one.
export const coverageReport = (section: RepoSection) =>
  filesOf(section, "Coverage").find((file) => file.format === "HTML")?.href;
