// A repo's Lighthouse page as a table: one row per audited page, one column per
// category any page has scores for, worst page first, with the mean of each
// category as a summary row. The rows come from lighthouse-pages.json, so the
// page is plain HTML and needs no script.
import type { PageScores } from "../../scripts/lighthouse-pages";
import { bandLabel, type ScoreBand, scoreBand } from "./reportDirectory";

const CATEGORIES = [
  ["performance", "Performance"],
  ["accessibility", "Accessibility"],
  ["best-practices", "Best practices"],
  ["seo", "SEO"],
] as const;

export interface Cell {
  score: number | null;
  band?: ScoreBand;
  word?: string;
}

export interface TableRow {
  page: string;
  html: string;
  json: string;
  cells: Cell[];
}

export interface LighthouseTable {
  categories: { key: string; label: string }[];
  average: Record<string, number>;
  rows: TableRow[];
}

const cellOf = (score: number | undefined): Cell =>
  typeof score === "number"
    ? { score, band: scoreBand(score), word: bandLabel(score) }
    : { score: null };

export function lighthouseTable(pages: PageScores[], dir: string): LighthouseTable {
  const categories = CATEGORIES.filter(([key]) =>
    pages.some((page) => typeof page.scores[key] === "number"),
  ).map(([key, label]) => ({ key, label }));
  const lowest = (page: PageScores) =>
    Math.min(
      ...categories.map(({ key }) => page.scores[key]).filter((s): s is number => s !== undefined),
    );
  const rows = [...pages]
    .sort((a, b) => lowest(a) - lowest(b) || a.page.localeCompare(b.page))
    .map((page) => ({
      page: page.page,
      html: new URL(page.html, dir).href,
      json: new URL(page.json, dir).href,
      cells: categories.map(({ key }) => cellOf(page.scores[key])),
    }));
  const average = Object.fromEntries(
    categories.map(({ key }) => {
      const scores = pages.flatMap((page) => page.scores[key] ?? []);
      return [key, Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)];
    }),
  );
  return { categories, average, rows };
}
