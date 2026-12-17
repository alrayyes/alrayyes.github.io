// The five fixed columns on a repo row (CI, coverage, Lighthouse, Docs, Reports).
// RepoRow and the card's column header both use this, so they can't drift apart.
// It is a whole class name so Tailwind finds it when it scans the source.
export const COLUMNS = "@3xl:grid-cols-[6.5rem_8rem_6rem_5.5rem_6.5rem]";

// The colour band of a coverage bar: 80 and over is green, 50 and over amber.
export function coveragePill(percent: number | undefined): "green" | "amber" | "red" | undefined {
  if (percent === undefined) return undefined;
  if (percent >= 80) return "green";
  return percent >= 50 ? "amber" : "red";
}

// A Lighthouse category's full name and the short label the pill shows.
export const CATEGORY_LABELS: Record<string, { name: string; short: string }> = {
  performance: { name: "Performance", short: "Perf" },
  accessibility: { name: "Accessibility", short: "A11y" },
  "best-practices": { name: "Best practices", short: "Practices" },
  seo: { name: "SEO", short: "SEO" },
};
