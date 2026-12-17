// Reads each repo's published Cobertura file and writes its line coverage to
// src/data/coverage.json, which the front page's rows show as a pill. The
// `build` job in ci.yml runs it just before `bun run build`. It runs at build
// time, not in the browser, so the page stays plain HTML and a visitor makes no
// request per repo. The copy in git is a seed so a local build and the tests
// stay off the network.
//
// A lookup that fails keeps that repo's previous value, and when every lookup
// fails the file is left alone. A file with no `line-rate`, or no valid lines,
// gives the repo no value, so no row shows a made-up 0%. Run it as
// `bun scripts/coverage-repos.ts [out-file]`.
import { readFileSync, writeFileSync } from "node:fs";

export interface Snapshot {
  repos: Record<string, number>;
}

export interface Entry {
  name: string;
  coverageXml: string;
}

export type FetchText = (url: string) => Promise<string>;

// The attributes on Cobertura's root element. Build time has no DOM, and the
// root is one tag, so a pattern reads it.
function rootAttributes(xml: string): Map<string, string> {
  const root = /<coverage\s([^>]*)>/.exec(xml);
  return new Map([...(root?.[1] ?? "").matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

export function lineCoverage(xml: string): number | undefined {
  const attributes = rootAttributes(xml);
  if (attributes.get("lines-valid") === "0") return undefined;
  const rate = Number(attributes.get("line-rate"));
  if (!attributes.has("line-rate") || !Number.isFinite(rate)) return undefined;
  return Math.round(rate * 100);
}

export async function buildCoverage({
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
    entries.map(async (entry): Promise<[string, number | undefined]> => {
      try {
        return [entry.name, lineCoverage(await fetchText(entry.coverageXml))];
      } catch {
        failed++;
        return [entry.name, previous?.repos[entry.name]];
      }
    }),
  );
  if (entries.length > 0 && failed === entries.length) return null;
  return {
    repos: Object.fromEntries(
      looked.flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])),
    ),
  };
}

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// This site is the user site, so its reports sit at the root rather than under
// /<repo>/, and its catalogue entry lists none.
const SITE = {
  name: "alrayyes.github.io",
  coverageXml: "https://apis.ryankes.eu/reports/coverage/coverage.xml",
};

function readEntries(): Entry[] {
  const { apis } = readJson("src/data/apis.json");
  const { repos } = readJson("src/data/repos.json");
  type Raw = { repo: string; reports?: { coverageXml?: string }; sdks?: Raw[] };
  const flat: Raw[] = [...apis.flatMap((api: Raw) => [api, ...(api.sdks ?? [])]), ...repos];
  return [
    SITE,
    ...flat.flatMap((entry) =>
      entry.reports?.coverageXml
        ? [
            {
              name: entry.repo.replace(/\/+$/, "").split("/").pop() ?? entry.repo,
              coverageXml: entry.reports.coverageXml,
            },
          ]
        : [],
    ),
  ];
}

if (import.meta.main) {
  const out = process.argv[2] ?? "src/data/coverage.json";
  let previous: Snapshot | undefined;
  try {
    previous = readJson(out);
  } catch {}
  const snapshot = await buildCoverage({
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
    console.log(`wrote coverage for ${Object.keys(snapshot.repos).length} repos to ${out}`);
  } else {
    console.warn(`every lookup failed, so ${out} is unchanged`);
  }
}
