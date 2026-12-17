import { expect, test } from "bun:test";
import { absoluteImages, overviewOf, pageFile, pageOf, rewriteLinks, slugOf } from "./docsPages";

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

test("links between docs files go to the generated routes", () => {
  const out = rewriteLinks("See [other](other.md#a) and [two](./Two.md).", "repo", [
    "other",
    "two",
  ]);
  expect(out).toBe("See [other](/docs/repo/other/#a) and [two](/docs/repo/two/).");
});

test("a link to docs/ from the README goes to the route too", () => {
  expect(rewriteLinks("[x](docs/x.md)", "repo", ["x"])).toBe("[x](/docs/repo/x/)");
});

test("a link to the README goes to the overview", () => {
  expect(rewriteLinks("[home](../README.md) [r](README.md#a)", "repo", [])).toBe(
    "[home](/docs/repo/) [r](/docs/repo/#a)",
  );
});

test("external links, anchors and unknown files are left alone", () => {
  const body = "[a](https://x.dev/y.md) [b](#top) [c](missing.md)";
  expect(rewriteLinks(body, "repo", ["other"])).toBe(body);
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
