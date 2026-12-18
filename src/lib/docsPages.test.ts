import { expect, test } from "bun:test";
import {
  absoluteImages,
  overviewOf,
  pageFile,
  pageOf,
  rewriteLinks,
  slugOf,
  slugsFor,
  splitFrontmatter,
} from "./docsPages";

test("the overview drops the H1 and the badge lines", () => {
  const readme = [
    "# hush-hush",
    "",
    "[![CI](https://x/badge.svg)](https://x) [![Go](https://y/b.svg)](https://y)",
    "![logo](a.png)",
    "",
    "Self-hosted secrets store.",
    "",
    "## Usage",
  ].join("\n");
  expect(overviewOf(readme)).toBe("Self-hosted secrets store.\n\n## Usage\n");
});

test("a badge-looking line inside a code fence stays", () => {
  const readme = "# x\n\n```md\n![a](b.png)\n```\n";
  expect(overviewOf(readme)).toContain("![a](b.png)");
});

test("a page takes its H1 as the title and drops it from the body", () => {
  const page = pageOf("docs/Restore-Guide.md", "# Restoring data\n\nSteps.\n");
  expect(page).toEqual({ slug: "restore-guide", title: "Restoring data", body: "Steps.\n" });
});

test("a page with no H1 is titled from its file name", () => {
  const page = pageOf("docs/api_tokens.md", "Text.\n");
  expect(page.title).toBe("Api tokens");
});

test("slugs are the lower-cased file name without the extension", () => {
  expect(slugOf("docs/Backup-Notes.md")).toBe("backup-notes");
});

const docs = { "docs/other.md": "other", "docs/Two.md": "two", "docs/x.md": "x" };

test("links between docs files go to the generated routes", () => {
  const out = rewriteLinks(
    'See [other](other.md#a), [two](./Two.md) and [t](x.md "tip").',
    "repo",
    docs,
    "docs",
  );
  expect(out).toBe(
    'See [other](/docs/repo/other/#a), [two](/docs/repo/two/) and [t](/docs/repo/x/ "tip").',
  );
});

test("a link to docs/ from the README goes to the route too", () => {
  expect(rewriteLinks("[x](docs/x.md)", "repo", docs)).toBe("[x](/docs/repo/x/)");
});

test("a link to the README goes to the overview", () => {
  expect(rewriteLinks("[home](../README.md)", "repo", {}, "docs")).toBe("[home](/docs/repo/)");
  expect(rewriteLinks("[r](README.md#a)", "repo", {})).toBe("[r](/docs/repo/#a)");
});

test("external links, anchors and unknown files are left alone", () => {
  const body = "[a](https://x.dev/y.md) [b](#top) [c](missing.md)";
  expect(rewriteLinks(body, "repo", docs)).toBe(body);
});

test("a link to a same-named file outside docs/ is left alone", () => {
  const body = "[a](src/other.md) [b](../other/other.md) [c](sub/README.md)";
  expect(rewriteLinks(body, "repo", docs)).toBe(body);
});

test("links in a code fence are left alone, even inside a longer fence", () => {
  const body = "````md\n```\n[x](docs/x.md)\n```\n[x](docs/x.md)\n````\n[x](docs/x.md)";
  expect(rewriteLinks(body, "repo", docs)).toBe(
    "````md\n```\n[x](docs/x.md)\n```\n[x](docs/x.md)\n````\n[x](/docs/repo/x/)",
  );
});

test("a docs file named index or readme is not the Overview, and collisions get a suffix", () => {
  expect(slugsFor(["docs/index.md", "docs/README.md", "docs/Foo.md", "docs/foo.md"])).toEqual({
    "docs/index.md": "docs-index",
    "docs/README.md": "docs-readme",
    "docs/Foo.md": "foo",
    "docs/foo.md": "foo-2",
  });
});

test("a page's own frontmatter is read, not left in the body", () => {
  const out = pageOf("docs/hosting.md", "---\ntitle: Hosting it\ntags: [a]\n---\n\nText.\n");
  expect(out.title).toBe("Hosting it");
  expect(out.body).toBe("Text.\n");
  expect(splitFrontmatter("no block\n")).toEqual({ body: "no block\n" });
  expect(overviewOf("---\ntitle: x\n---\n# Name\n\nText.\n")).toBe("Text.\n");
});

test("an H1 inside a fence is not the title", () => {
  const out = pageOf("docs/a.md", "```sh\n# comment\n```\n\n# Real\n");
  expect(out.title).toBe("Real");
  expect(out.body).toContain("# comment");
});

test("images with a title or single quotes are made absolute, fences are not", () => {
  const out = absoluteImages(
    "![a](pic.png \"t\") <img src='p.png'>\n```\n![a](pic.png)\n```",
    "o/r",
    "docs",
  );
  expect(out).toBe(
    "![a](https://raw.githubusercontent.com/o/r/HEAD/docs/pic.png \"t\") <img src='https://raw.githubusercontent.com/o/r/HEAD/docs/p.png'>\n```\n![a](pic.png)\n```",
  );
});

test("a page file carries its title and sidebar order", () => {
  const file = pageFile({ slug: "x", title: 'Say "hi"', body: "Body.\n" }, 2);
  expect(file).toBe('---\ntitle: "Say \\"hi\\""\nsidebar:\n  order: 2\n---\n\nBody.\n');
});

test("a relative image points at the file on GitHub", () => {
  const out = absoluteImages("![a](pictures/x.webp) ![b](../img/y.png)", "alrayyes/wiki", "docs");
  expect(out).toBe(
    "![a](https://raw.githubusercontent.com/alrayyes/wiki/HEAD/docs/pictures/x.webp) ![b](https://raw.githubusercontent.com/alrayyes/wiki/HEAD/img/y.png)",
  );
});

test("an absolute or external image is left alone", () => {
  const body = "![a](https://x.dev/a.png) ![b](/a.png) ![c](data:image/png;base64,AA)";
  expect(absoluteImages(body, "alrayyes/wiki", "")).toBe(body);
});

test("an html img with a relative src points at GitHub too", () => {
  expect(absoluteImages('<img src="logo.svg" width="40">', "alrayyes/x", "")).toBe(
    '<img src="https://raw.githubusercontent.com/alrayyes/x/HEAD/logo.svg" width="40">',
  );
});

test("reference definitions for pulled docs files go to the routes", () => {
  const body = '[a][x] [b][y]\n\n[x]: ./x.md#part "Title"\n[y]: <../README.md>';
  expect(rewriteLinks(body, "repo", { "docs/x.md": "x" }, "docs")).toBe(
    '[a][x] [b][y]\n\n[x]: /docs/repo/x/#part "Title"\n[y]: /docs/repo/',
  );
});

test("reference definitions elsewhere, footnotes and fenced ones are left alone", () => {
  const body = "[e]: https://example.com/a.md\n[u]: unknown.md\n[^n]: x.md\n```\n[x]: x.md\n```";
  expect(rewriteLinks(body, "repo", { "x.md": "x" })).toBe(body);
});

test("a relative image defined by reference points at the raw file", () => {
  expect(absoluteImages("![l][logo]\n\n[logo]: logo.png\n[d]: other.md", "o/r", "docs")).toBe(
    "![l][logo]\n\n[logo]: https://raw.githubusercontent.com/o/r/HEAD/docs/logo.png\n[d]: other.md",
  );
});

test("a title ending in # keeps it, and closing hashes still go", () => {
  expect(pageOf("a.md", "# Using C#\n").title).toBe("Using C#");
  expect(pageOf("a.md", "# Title ##\n").title).toBe("Title");
});

test("a prose line that only looks like a definition keeps its inline links rewritten", () => {
  const docs = { "setup.md": "setup" };
  expect(rewriteLinks("[WARNING]: Read [setup](setup.md) first.", "r", docs)).toBe(
    "[WARNING]: Read [setup](/docs/r/setup/) first.",
  );
  expect(absoluteImages("[NOTE]: see ![d](d.png) here", "o/r", "")).toBe(
    "[NOTE]: see ![d](https://raw.githubusercontent.com/o/r/HEAD/d.png) here",
  );
});

test("definitions in a CRLF file are rewritten and keep their line ending", () => {
  expect(rewriteLinks("[x]: x.md\r\ntext", "r", { "x.md": "x" })).toBe("[x]: /docs/r/x/\r\ntext");
});

test("a reference image with a fragment points at the raw file", () => {
  expect(absoluteImages("[l]: logo.png#gh-dark-mode-only", "o/r", "")).toContain(
    "raw.githubusercontent.com/o/r/HEAD/logo.png",
  );
});
