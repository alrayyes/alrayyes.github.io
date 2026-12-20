import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { description } = JSON.parse(read("package.json")) as { description: string };

// The repo's description on GitHub says the same, and is set by hand.
test("the page and the package describe the site the same way", () => {
  expect(read("src/layouts/Layout.astro")).toContain(`content="${description}"`);
  expect(description.length).toBeLessThanOrEqual(120);
  expect(description).toStartWith("A directory of my active public repos");
});

test("the disclaimer doesn't say the site only lists APIs", () => {
  expect(read("src/pages/disclaimer.astro")).not.toContain("listing APIs");
});

test("humans.txt names the components the site is built from", () => {
  expect(read("public/humans.txt")).toContain("Starlight: https://starlight.astro.build");
});
