// Reads each repo's published JUnit files and writes the summed totals to
// src/data/tests.json, which the front page's rows show.
// The `build` job in ci.yml runs it just before `bun run build`, at build time
// so the page stays plain HTML. The copy in git is a seed so a local build and
// the tests stay off the network.
//
// The catalogue's `reports.tests` is one URL, and it is either a JUnit file or
// the repo's tests folder. For a folder, the pipeline's index page links every
// `.xml` file in it (forge-dashboard has unit.xml and e2e.xml), so the totals
// sum them all and `files` keeps their URLs for the row's Raw files.
//
// A lookup that fails keeps that repo's previous value, and when every lookup
// fails the file is left alone. A repo whose files hold no JUnit gets no value.
// Run it as `bun scripts/tests-repos.ts [out-file]`.
import { readFileSync, writeFileSync } from "node:fs";

export interface Totals {
  tests: number;
  failed: number;
  errors: number;
  skipped: number;
  // Seconds the run took, summed over the files and rounded to a tenth.
  time: number;
}

export interface RepoTests extends Totals {
  files: string[];
}

export interface Snapshot {
  repos: Record<string, RepoTests>;
}

export interface Entry {
  name: string;
  tests: string;
  testsXml?: string[];
}

export type FetchText = (url: string) => Promise<string>;

const tenth = (seconds: number) => Math.round(seconds * 10) / 10;

const attributesOf = (tag: string) =>
  new Map([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

// The page's `junitSummary` rules, without a DOM: totals from the root when it
// has them, else counted from the test cases (bats' unit.xml has none).
export function junitTotals(xml: string): Totals | undefined {
  const root = /<(testsuites|testsuite)\b([^>]*)>/.exec(xml);
  if (!root) return undefined;
  const attributes = attributesOf(root[2] ?? "");
  const cases = [...xml.matchAll(/<testcase\b[^>]*?(?:\/>|>([\s\S]*?)<\/testcase>)/g)].map(
    (m) => m[1] ?? "",
  );
  const withChild = (child: RegExp) => cases.filter((body) => child.test(body)).length;
  const fromRoot = (attribute: string, counted: () => number) =>
    attributes.has(attribute) ? Number(attributes.get(attribute)) : counted();
  const seconds = (body: string) => Number(/\btime="([^"]*)"/.exec(body)?.[1] ?? 0) || 0;
  const caseTime = [...xml.matchAll(/<testcase\b([^>]*)>/g)].reduce(
    (sum, m) => sum + seconds(m[1] ?? ""),
    0,
  );
  return {
    tests: fromRoot("tests", () => cases.length),
    failed: fromRoot("failures", () => withChild(/<failure\b/)),
    errors: fromRoot("errors", () => withChild(/<error\b/)),
    skipped: fromRoot("skipped", () => withChild(/<skipped\b/)),
    time: tenth(attributes.has("time") ? Number(attributes.get("time")) || 0 : caseTime),
  };
}

export function xmlLinks(html: string, folder: string): string[] {
  const urls = [...html.matchAll(/href="([^"#?]+\.xml)"/g)].flatMap((m) =>
    m[1] ? [new URL(m[1], folder).href] : [],
  );
  return [...new Set(urls)];
}

async function testsOf(
  url: string,
  fetchText: FetchText,
  listed: string[] = [],
): Promise<RepoTests | undefined> {
  // The catalogue's own list wins: it needs no index page to scrape.
  const files =
    listed.length > 0 ? listed : url.endsWith(".xml") ? [url] : xmlLinks(await fetchText(url), url);
  const sums: Totals = { tests: 0, failed: 0, errors: 0, skipped: 0, time: 0 };
  const read: string[] = [];
  // One unreadable file would make the sum wrong, so it fails the whole repo.
  for (const file of await Promise.all(
    files.map(async (name) => [name, junitTotals(await fetchText(name))] as const),
  )) {
    const [name, totals] = file;
    if (!totals) continue;
    sums.tests += totals.tests;
    sums.failed += totals.failed;
    sums.errors += totals.errors;
    sums.skipped += totals.skipped;
    sums.time = tenth(sums.time + totals.time);
    read.push(name);
  }
  return read.length > 0 ? { ...sums, files: read } : undefined;
}

export async function buildTests({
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
    entries.map(async (entry): Promise<[string, RepoTests | undefined]> => {
      try {
        return [entry.name, await testsOf(entry.tests, fetchText, entry.testsXml)];
      } catch {
        failed++;
        return [entry.name, previous?.repos[entry.name]];
      }
    }),
  );
  if (entries.length > 0 && failed === entries.length) return null;
  return {
    repos: Object.fromEntries(looked.flatMap(([name, value]) => (value ? [[name, value]] : []))),
  };
}

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// This site is the user site, so its reports sit at the root rather than under
// /<repo>/, and its catalogue entry lists none.
const SITE = { name: "alrayyes.github.io", tests: "https://apis.ryankes.eu/reports/tests/" };

function readEntries(): Entry[] {
  const { apis } = readJson("src/data/apis.json");
  const { repos } = readJson("src/data/repos.json");
  type Raw = { repo: string; reports?: { tests?: string; testsXml?: string[] }; sdks?: Raw[] };
  const flat: Raw[] = [...apis.flatMap((api: Raw) => [api, ...(api.sdks ?? [])]), ...repos];
  return [
    SITE,
    ...flat.flatMap((entry) =>
      entry.reports?.tests
        ? [
            {
              name: entry.repo.replace(/\/+$/, "").split("/").pop() ?? entry.repo,
              tests: entry.reports.tests,
              testsXml: entry.reports.testsXml,
            },
          ]
        : [],
    ),
  ];
}

if (import.meta.main) {
  const out = process.argv[2] ?? "src/data/tests.json";
  let previous: Snapshot | undefined;
  try {
    previous = readJson(out);
  } catch {}
  const snapshot = await buildTests({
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
    console.log(`wrote test totals for ${Object.keys(snapshot.repos).length} repos to ${out}`);
  } else {
    console.warn(`every lookup failed, so ${out} is unchanged`);
  }
}
