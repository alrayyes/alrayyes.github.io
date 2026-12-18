// Reads each public catalogue repo's README.md and docs/*.md from GitHub and
// writes them as Starlight pages under src/content/docs/docs/<repo>/, plus
// src/data/docs.json, which the sidebar, the /docs/ landing page and the front
// page's Docs button build from. Run as `bun scripts/docs-pull.ts` from the
// repo root; the `build` job in ci.yml runs it just before `bun run build`,
// with the workflow's token. The output is committed as a seed, like the other
// data scripts', so a local build works with no network.
//
// A repo whose lookup fails keeps its previous pages, and when every lookup
// fails nothing is written, so a GitHub outage never empties the docs. A
// private repo is skipped, and so is one with no README.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import {
  absoluteImages,
  overviewOf,
  pageFile,
  pageOf,
  rewriteLinks,
  slugsFor,
} from "../src/lib/docsPages";

export interface DocsIndexEntry {
  description: string;
  pages: { slug: string; title: string }[];
}
export type DocsIndex = Record<string, DocsIndexEntry>;

export interface Entry {
  name: string;
  repo: string;
  description?: string;
  // The SDK or API reference, linked from the Overview.
  docs?: string;
}

// Where a repo's files come from. `list` gives the paths of the README and of
// the files directly under docs/.
export interface Source {
  isPrivate: (repo: string) => Promise<boolean>;
  list: (repo: string) => Promise<string[]>;
  read: (repo: string, path: string) => Promise<string>;
}

const DIR = "src/content/docs/docs";
const CONCURRENCY = 5;
const README = /^readme\.md$/i;
const DOC = /^docs\/[^/]+\.md$/i;

async function pullOne(entry: Entry, source: Source) {
  if (await source.isPrivate(entry.repo)) return undefined;
  const paths = await source.list(entry.repo);
  const readme = paths.find((path) => README.test(path));
  if (!readme) return undefined;
  const docs = paths
    .filter((path) => DOC.test(path))
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const slugs = slugsFor(docs);
  const ownerRepo = entry.repo.replace("https://github.com/", "").replace(/\/+$/, "");
  const files: Record<string, string> = {};
  const pages: DocsIndexEntry["pages"] = [{ slug: "", title: "Overview" }];
  const reference = entry.docs ? `\n[API reference](${entry.docs})\n` : "";
  const overview = overviewOf(await source.read(entry.repo, readme)) + reference;
  files[`${DIR}/${entry.name}/index.md`] = pageFile(
    {
      slug: "",
      title: "Overview",
      body: absoluteImages(rewriteLinks(overview, entry.name, slugs, ""), ownerRepo, ""),
    },
    0,
  );
  for (const [i, path] of docs.entries()) {
    const page = { ...pageOf(path, await source.read(entry.repo, path)), slug: slugs[path] ?? "" };
    files[`${DIR}/${entry.name}/${page.slug}.md`] = pageFile(
      {
        ...page,
        body: absoluteImages(rewriteLinks(page.body, entry.name, slugs, "docs"), ownerRepo, "docs"),
      },
      i + 1,
    );
    pages.push({ slug: page.slug, title: page.title });
  }
  return { files, entry: { description: entry.description ?? "", pages } };
}

export async function pullDocs({
  entries,
  source,
  previous = {},
  log = () => {},
}: {
  entries: Entry[];
  source: Source;
  previous?: DocsIndex;
  log?: (message: string) => void;
}): Promise<{ files: Record<string, string>; index: DocsIndex } | null> {
  const files: Record<string, string> = {};
  const index: DocsIndex = {};
  let failed = 0;
  const one = async (entry: Entry) => {
    try {
      const pulled = await pullOne(entry, source);
      if (!pulled) return;
      Object.assign(files, pulled.files);
      index[entry.name] = pulled.entry;
    } catch (error) {
      failed++;
      log(`${entry.name}: ${error instanceof Error ? error.message : error}`);
      const old = previous[entry.name];
      if (old) index[entry.name] = old;
    }
  };
  // A few at a time: all of them at once trips GitHub's secondary rate limit.
  for (let i = 0; i < entries.length; i += CONCURRENCY) {
    await Promise.all(entries.slice(i, i + CONCURRENCY).map(one));
  }
  if (entries.length > 0 && failed === entries.length) return null;
  const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
  return { files, index: sorted };
}

function githubSource(token: string | undefined): Source {
  const headers: Record<string, string> = {
    "x-github-api-version": "2022-11-28",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
  const slug = (repo: string) => repo.replace("https://github.com/", "");
  const get = async (path: string, accept: string) => {
    const response = await fetch(`https://api.github.com${path}`, {
      headers: { ...headers, accept },
    });
    if (response.status === 404) return undefined;
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response;
  };
  const names = async (repo: string, dir: string) => {
    const response = await get(
      `/repos/${slug(repo)}/contents/${dir}`,
      "application/vnd.github+json",
    );
    if (!response) return [];
    const body = (await response.json()) as { name: string; path: string; type: string }[];
    return body.filter((item) => item.type === "file").map((item) => item.path);
  };
  return {
    isPrivate: async (repo) => {
      const response = await get(`/repos/${slug(repo)}`, "application/vnd.github+json");
      if (!response) return true;
      return ((await response.json()) as { private: boolean }).private;
    },
    list: async (repo) => [...(await names(repo, "")), ...(await names(repo, "docs"))],
    read: async (repo, path) => {
      const response = await get(
        `/repos/${slug(repo)}/contents/${path}`,
        "application/vnd.github.raw+json",
      );
      if (!response) throw new Error(`${path}: missing`);
      return response.text();
    },
  };
}

// Not this site's docs to publish: `wiki` is a Quartz fork, so its pages are
// Quartz's own documentation.
const EXCLUDED = new Set(["wiki"]);

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

function readEntries(): Entry[] {
  const { apis } = readJson("src/data/apis.json");
  const { repos } = readJson("src/data/repos.json");
  const flat = [...apis.flatMap((api: Entry & { sdks: Entry[] }) => [api, ...api.sdks]), ...repos];
  const seen = new Map<string, Entry>();
  for (const entry of flat as Entry[]) {
    const name = entry.repo.replace(/\/+$/, "").split("/").pop() ?? entry.repo;
    if (!seen.has(name) && !EXCLUDED.has(name))
      seen.set(name, { name, repo: entry.repo, description: entry.description, docs: entry.docs });
  }
  return [...seen.values()];
}

// The folders to clear before writing: all but those whose repo is still listed
// and whose lookup failed, which have no files in this pull.
export function staleDirs(
  folders: string[],
  pulled: { index: object; files: Record<string, string> },
  dir: string,
): string[] {
  const refreshed = (name: string) =>
    Object.keys(pulled.files).some((f) => f.startsWith(`${dir}/${name}/`));
  return folders.filter((name) => !(name in pulled.index) || refreshed(name));
}

if (import.meta.main) {
  const out = "src/data/docs.json";
  let previous: DocsIndex = {};
  try {
    previous = readJson(out).repos;
  } catch {}
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  const pulled = await pullDocs({
    entries: readEntries(),
    source: githubSource(token),
    previous,
    log: (message) => console.warn(`::warning::docs-pull ${message}`),
  });
  if (!pulled) {
    console.warn(`every lookup failed, so ${DIR} and ${out} are unchanged`);
  } else {
    // Every repo directory goes, then the pulled ones are written back, so a
    // page a repo dropped, and a repo no longer listed, leave with it. A repo
    // whose lookup failed has no files in this pull, so its directory stays.
    const dirs = existsSync(DIR) ? readdirSync(DIR) : [];
    const folders = dirs.filter((name) => statSync(`${DIR}/${name}`).isDirectory());
    for (const name of staleDirs(folders, pulled, DIR)) {
      rmSync(`${DIR}/${name}`, { recursive: true, force: true });
    }
    for (const [path, text] of Object.entries(pulled.files)) {
      mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
      writeFileSync(path, text);
    }
    writeFileSync(out, `${JSON.stringify({ repos: pulled.index }, null, 2)}\n`);
    console.log(`wrote ${Object.keys(pulled.index).length} repos to ${out}`);
    if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  }
}
