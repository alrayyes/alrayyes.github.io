// The reports a repo publishes to its Pages site, as the catalogue lists them
// (see apis.schema.json). Fixed order, so every card reads the same.
export interface Reports {
  lighthouse?: string;
  // The folder (a URL ending in /) the tests are published to, or, until a repo
  // publishes an index page, one JUnit .xml file.
  tests?: string;
  // The JUnit files under `tests`, one URL per runner.
  testsXml?: string[];
  coverage?: string;
  coverageXml?: string;
  // What wrote the HTML coverage report. No page shows it now.
  coverageTool?: CoverageTool;
}

export type CoverageTool = "go" | "coverage.py" | "phpunit" | "genhtml";

export interface ReportLink {
  label: string;
  href: string;
}

const LABELS: ReadonlyArray<
  readonly [Exclude<keyof Reports, "testsXml" | "coverageTool">, string]
> = [
  ["lighthouse", "Lighthouse"],
  ["tests", "Test results"],
  ["coverage", "Coverage"],
  ["coverageXml", "Coverage (XML)"],
];

export function reportLinks(reports: Reports | undefined): ReportLink[] {
  if (!reports) return [];
  return LABELS.flatMap(([key, label]) => {
    const href = reports[key];
    return href ? [{ label, href }] : [];
  });
}
