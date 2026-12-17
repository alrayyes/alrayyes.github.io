// The reports a repo publishes to its Pages site, as the catalogue lists them
// (see apis.schema.json). Fixed order, so every card reads the same.
export interface Reports {
  lighthouse?: string;
  // One JUnit .xml file, or a folder (a URL ending in /) holding several.
  tests?: string;
  coverage?: string;
  coverageXml?: string;
  // What wrote the HTML coverage report, so the report page can name it.
  coverageTool?: CoverageTool;
}

export type CoverageTool = "go" | "coverage.py" | "phpunit" | "genhtml";

export interface ReportLink {
  label: string;
  href: string;
}

const LABELS: ReadonlyArray<readonly [keyof Reports, string]> = [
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
