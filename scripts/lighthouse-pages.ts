// Reads each repo's Lighthouse manifest and writes one entry per audited page,
// with its scores and report path, to src/data/lighthouse-pages.json. The
// repo's Lighthouse page shows them as a table. The `build` job in ci.yml runs
// it just before `bun run build`, at build time so the page stays plain HTML.
// The copy in git is a seed so a local build and the tests stay off the network.
//
// Only a page's representative run counts, so a repo that audits a page three
// times isn't counted three times. Lighthouse CI's own paths are absolute paths
// on the runner that made them, so only the file name is used. The scores come
// from each page's report JSON, since not every manifest carries a summary. A
// category with no score is left out of `scores`, never written as 0.
//
// A lookup that fails keeps that repo's previous rows, and when every lookup
// fails the file is left alone. A repo with no manifest has no rows, and its
// page keeps the live fallback in src/scripts/repoReports.ts. Run it as
// `bun scripts/lighthouse-pages.ts [out-file]`.
import { readFileSync, writeFileSync } from "node:fs";
import { scoresFromReport } from "../src/lib/reportDirectory";

export interface PageScores {
  page: string;
  html: string;
  json: string;
  scores: Record<string, number>;
}

export interface Snapshot {
  repos: Record<string, PageScores[]>;
}

export interface Entry {
  name: string;
  lighthouse: string;
}

export type FetchText = (url: string) => Promise<string>;

interface ManifestRun {
  url: string;
  isRepresentativeRun?: boolean;
  htmlPath: string;
  jsonPath: string;
}

const baseName = (path: string) => path.split("/").pop() ?? path;

export function pagesFromManifest(manifest: ManifestRun[]) {
  const byPage = new Map<string, ManifestRun[]>();
  for (const entry of manifest) {
    const page = new URL(entry.url).pathname || "/";
    byPage.set(page, [...(byPage.get(page) ?? []), entry]);
  }
  return [...byPage.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([page, runs]) => {
      const chosen = (runs.find((run) => run.isRepresentativeRun) ?? runs[0]) as ManifestRun;
      return { page, html: baseName(chosen.htmlPath), json: baseName(chosen.jsonPath) };
    });
}

// A link to one report page names its directory by what comes before the file.
const directoryOf = (url: string) =>
  url.endsWith("/") ? url : url.slice(0, url.lastIndexOf("/") + 1);

async function pagesOf(link: string, fetchText: FetchText): Promise<PageScores[]> {
  const dir = directoryOf(link);
  const manifest = JSON.parse(await fetchText(new URL("manifest.json", dir).href));
  if (!Array.isArray(manifest)) throw new Error(`no manifest in ${dir}`);
  return Promise.all(
    pagesFromManifest(manifest).map(async ({ page, html, json }) => ({
      page,
      html,
      json,
      scores: scoresFromReport(JSON.parse(await fetchText(new URL(json, dir).href))) ?? {},
    })),
  );
}

export async function buildPages({
  entries,
  fetchText,
  previous,
}: {
  entries: Entry[];
  fetchText: FetchText;
  previous?: Snapshot;
}): Promise<Snapshot | null> {
  let failed = 0;
  const looked = await Promise.all(
    entries.map(async (entry): Promise<[string, PageScores[] | undefined]> => {
      try {
        return [entry.name, await pagesOf(entry.lighthouse, fetchText)];
      } catch {
        failed++;
        return [entry.name, previous?.repos[entry.name]];
      }
    }),
  );
  if (entries.length > 0 && failed === entries.length) return null;
  return {
    repos: Object.fromEntries(looked.flatMap(([name, rows]) => (rows ? [[name, rows]] : []))),
  };
}

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

function readEntries(): Entry[] {
  const { apis } = readJson("src/data/apis.json");
  const { repos } = readJson("src/data/repos.json");
  type Raw = { repo: string; reports?: { lighthouse?: string }; sdks?: Raw[] };
  const flat: Raw[] = [...apis.flatMap((api: Raw) => [api, ...(api.sdks ?? [])]), ...repos];
  return flat.flatMap((entry) =>
    entry.reports?.lighthouse
      ? [
          {
            name: entry.repo.replace(/\/+$/, "").split("/").pop() ?? entry.repo,
            lighthouse: entry.reports.lighthouse,
          },
        ]
      : [],
  );
}

if (import.meta.main) {
  const out = process.argv[2] ?? "src/data/lighthouse-pages.json";
  let previous: Snapshot | undefined;
  try {
    previous = readJson(out);
  } catch {}
  const snapshot = await buildPages({
    entries: readEntries(),
    fetchText: async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.text();
    },
    previous,
  });
  if (snapshot) {
    writeFileSync(out, `${JSON.stringify(snapshot, null, 2)}\n`);
    console.log(`wrote Lighthouse pages for ${Object.keys(snapshot.repos).length} repos to ${out}`);
  } else {
    console.warn(`every lookup failed, so ${out} is unchanged`);
  }
}
