// Turns a repo's README and docs/*.md into Starlight pages. Pure, so the pull
// script (scripts/docs-pull.ts) only has to fetch and write.

export interface DocsPage {
  slug: string;
  title: string;
  body: string;
}

// A line made of nothing but images, or images wrapped in links: a badge row.
const BADGE_LINE = /^\s*(?:\[?!\[[^\]]*\]\([^)]*\)(?:\]\([^)]*\))?\s*)+$/;
// A closing run of hashes only counts after a space, so "C#" keeps its own.
const H1 = /^#\s+(.+?)(?:\s+#+)?\s*$/;
// A reference definition, `[label]: target "title"`. Footnotes (`[^n]:`) aren't.
// Only a title may follow the target, so prose such as "[NOTE]: read this"
// stays prose.
const DEFINITION =
  /^( {0,3}\[(?!\^)[^\]]+\]:\s*)<?([^\s>]+)>?((?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*)$/;

export const slugOf = (path: string): string =>
  (path.split("/").pop() ?? path).replace(/\.md$/i, "").toLowerCase();

// Visits each line, telling it whether it sits in a code fence; `visit` returns
// the line to keep, or undefined to drop it. A fence closes on the same
// character, at least as long as the one that opened it, so a four-tick fence
// can hold a three-tick one.
function walk(markdown: string, visit: (line: string, fenced: boolean) => string | undefined) {
  let open: { char: string; length: number } | undefined;
  const out: string[] = [];
  for (const line of markdown.split("\n")) {
    const fence = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    let fenced = !!open;
    if (fence?.[1]) {
      const [char, length] = [fence[1].charAt(0), fence[1].length];
      if (!open) open = { char, length };
      else if (open.char === char && length >= open.length && !fence[2]?.trim()) open = undefined;
      fenced = true;
    }
    const kept = visit(line, fenced);
    if (kept !== undefined) out.push(kept);
  }
  return out;
}

// Drops each line `drop` picks, outside code fences.
const outsideFences = (markdown: string, drop: (line: string) => boolean): string[] =>
  walk(markdown, (line, fenced) => (fenced || !drop(line) ? line : undefined));

// A leading YAML block: the page's own frontmatter, not content.
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function splitFrontmatter(markdown: string): { title?: string; body: string } {
  const match = FRONTMATTER.exec(markdown);
  if (!match) return { body: markdown };
  const title = /^title:\s*(.+?)\s*$/m.exec(match[1] ?? "")?.[1]?.replace(/^(["'])(.*)\1$/, "$2");
  return { title, body: markdown.slice(match[0].length) };
}

function tidy(lines: string[]): string {
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n");
  return `${text.replace(/^\n+/, "").replace(/\n+$/, "")}\n`;
}

// The README as the Overview page: no H1 and no badge rows, since the page has
// its own title and the front page already shows the badges.
export function overviewOf(readme: string): string {
  let sawH1 = false;
  return tidy(
    outsideFences(splitFrontmatter(readme).body, (line) => {
      if (!sawH1 && H1.test(line)) {
        sawH1 = true;
        return true;
      }
      return BADGE_LINE.test(line);
    }),
  );
}

const humanise = (slug: string): string => {
  const words = slug.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// One docs file as a page: its first H1 is the title and leaves the body.
export function pageOf(path: string, markdown: string): DocsPage {
  const slug = slugOf(path);
  const { title: declared, body: content } = splitFrontmatter(markdown);
  let title: string | undefined;
  const lines = outsideFences(content, (line) => {
    if (title === undefined) {
      const match = H1.exec(line);
      if (match?.[1]) {
        title = match[1];
        return true;
      }
    }
    return false;
  });
  return { slug, title: declared ?? title ?? humanise(slug), body: tidy(lines) };
}

// The slug each docs file is served at. `index` and `readme` are the Overview's,
// so a docs file with either name is served as `docs-<name>`, and a name that
// collides with another file's after lowercasing gets a numeric suffix.
export function slugsFor(paths: string[]): Record<string, string> {
  const taken = new Set<string>(["index", "readme"]);
  const out: Record<string, string> = {};
  for (const path of paths) {
    let slug = slugOf(path);
    if (slug === "index" || slug === "readme") slug = `docs-${slug}`;
    const base = slug;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    out[path] = slug;
  }
  return out;
}

const resolvePath = (dir: string, target: string): string => {
  const parts = dir ? dir.split("/") : [];
  for (const part of target.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "." && part !== "") parts.push(part);
  }
  return parts.join("/");
};

// Rewrites relative links to a .md file into the generated route. `docs` maps
// each pulled docs file's path to its slug and `dir` is the folder the page
// came from, so only a link that resolves to the root README or to a pulled
// docs file changes. Anything else, such as an external link, a file that
// wasn't pulled or a README in a subfolder, stays as written. Code fences are
// left alone.
export function rewriteLinks(
  body: string,
  repo: string,
  docs: Record<string, string>,
  dir = "",
): string {
  const byLower = new Map(Object.entries(docs).map(([path, slug]) => [path.toLowerCase(), slug]));
  const route = (target: string): string | undefined => {
    if (/^[a-z][a-z0-9+.-]*:|^\//i.test(target)) return undefined;
    const path = resolvePath(dir, target);
    if (path.toLowerCase() === "readme.md") return `/docs/${repo}/`;
    const slug = byLower.get(path.toLowerCase());
    return slug ? `/docs/${repo}/${slug}/` : undefined;
  };
  const link = /\]\(<?([^)\s>]+?\.md)(#[^)\s>]*)?>?((?:\s+"[^"]*")?)\)/gi;
  return walk(body, (line, fenced) => {
    if (fenced) return line;
    const definition = DEFINITION.exec(line);
    if (definition) {
      const [, label, target = "", rest] = definition;
      const [, file = "", hash = ""] = /^(.+?\.md)(#.*)?$/i.exec(target) ?? [];
      const to = file && route(file);
      return to ? `${label}${to}${hash}${rest}` : line;
    }
    return line.replace(link, (whole, target: string, hash = "", title = "") => {
      const to = route(target);
      return to ? `](${to}${hash}${title})` : whole;
    });
  }).join("\n");
}

// The file written for a page. `order` keeps the sidebar in the docs/ order.
export function pageFile(page: DocsPage, order: number): string {
  const title = JSON.stringify(page.title);
  return `---\ntitle: ${title}\nsidebar:\n  order: ${order}\n---\n\n${page.body}`;
}

// Images aren't copied (out of scope), so a relative one points at the file in
// the repo, which GitHub serves raw. `dir` is the folder the page came from.
export function absoluteImages(body: string, ownerRepo: string, dir: string): string {
  const resolve = (target: string): string | undefined => {
    if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return undefined;
    const parts = dir ? dir.split("/") : [];
    for (const part of target.split("?")[0]?.split("/") ?? []) {
      if (part === "..") parts.pop();
      else if (part !== ".") parts.push(part);
    }
    return `https://raw.githubusercontent.com/${ownerRepo}/HEAD/${parts.join("/")}`;
  };
  const image = /(!\[[^\]]*\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g;
  const tag = /(<img\b[^>]*?\ssrc=(["']))([^"']+)(\2)/gi;
  return walk(body, (line, fenced) => {
    if (fenced) return line;
    const definition = DEFINITION.exec(line);
    if (definition) {
      const [, label, target = "", rest] = definition;
      const url = /\.(png|jpe?g|gif|svg|webp|avif)([?#]|$)/i.test(target) && resolve(target);
      return url ? `${label}${url}${rest}` : line;
    }
    return line
      .replace(image, (whole, a, target, c) => {
        const url = resolve(target);
        return url ? `${a}${url}${c}` : whole;
      })
      .replace(tag, (whole, a, _quote, target, c) => {
        const url = resolve(target);
        return url ? `${a}${url}${c}` : whole;
      });
  }).join("\n");
}
