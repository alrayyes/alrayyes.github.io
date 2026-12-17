// Turns a repo's README and docs/*.md into Starlight pages. Pure, so the pull
// script (scripts/docs-pull.ts) only has to fetch and write.

export interface DocsPage {
  slug: string;
  title: string;
  body: string;
}

// A line made of nothing but images, or images wrapped in links: a badge row.
const BADGE_LINE = /^\s*(?:\[?!\[[^\]]*\]\([^)]*\)(?:\]\([^)]*\))?\s*)+$/;
const H1 = /^#\s+(.+?)\s*#*\s*$/;

export const slugOf = (path: string): string =>
  (path.split("/").pop() ?? path).replace(/\.md$/i, "").toLowerCase();

// Applies `keep` to each line outside a code fence.
function outsideFences(markdown: string, drop: (line: string) => boolean): string[] {
  let fenced = false;
  return markdown.split("\n").filter((line) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    return fenced || !drop(line);
  });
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
    outsideFences(readme, (line) => {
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
  let title: string | undefined;
  const lines = outsideFences(markdown, (line) => {
    if (title === undefined) {
      const match = H1.exec(line);
      if (match?.[1]) {
        title = match[1];
        return true;
      }
    }
    return false;
  });
  return { slug, title: title ?? humanise(slug), body: tidy(lines) };
}

// Rewrites relative links to a .md file into the generated route. A link to a
// file that wasn't pulled, an external link and an anchor stay as written.
export function rewriteLinks(body: string, repo: string, slugs: string[]): string {
  return body.replace(/\]\(([^)\s]+?\.md)(#[^)\s]*)?\)/gi, (whole, target: string, hash = "") => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return whole;
    const name = (target.split("/").pop() ?? target).replace(/\.md$/i, "");
    if (name.toUpperCase() === "README") return `](/docs/${repo}/${hash})`;
    const slug = name.toLowerCase();
    return slugs.includes(slug) ? `](/docs/${repo}/${slug}/${hash})` : whole;
  });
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
  return body
    .replace(/(!\[[^\]]*\]\()([^)\s]+)(\))/g, (whole, a, target, c) => {
      const url = resolve(target);
      return url ? `${a}${url}${c}` : whole;
    })
    .replace(/(<img\b[^>]*?\ssrc=")([^"]+)(")/gi, (whole, a, target, c) => {
      const url = resolve(target);
      return url ? `${a}${url}${c}` : whole;
    });
}
