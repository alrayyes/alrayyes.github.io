import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

const row = (page: import("@playwright/test").Page, name: string) =>
  page.locator(`[data-repo-row][data-name="${name}"]`);

const section = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("region", { name, exact: true });

test("every scaffold sits in the Scaffolds section, under its description", async ({ page }) => {
  await page.goto("/");
  const group = section(page, "Scaffolds");
  await expect(group.getByText("Starter templates new repos are generated from.")).toBeVisible();
  await expect(group.locator('[data-repo-row][data-name="scaffold-go-api"]')).toHaveCount(1);
  await expect(page.locator('[data-repo-row][data-kind="Scaffold"]')).toHaveCount(
    await group.locator('[data-repo-row][data-kind="Scaffold"]').count(),
  );
});

test("the groups repos.json declares are cards with a type label and a repo count", async ({
  page,
}) => {
  await page.goto("/");
  const washy = section(page, "washy-washy");
  await expect(washy.getByText("Product", { exact: true })).toBeVisible();
  await expect(washy.locator("[data-group-count]")).toHaveText("4 repos");
  await expect(washy.locator("[data-repo-row]")).toHaveCount(4);
  for (const name of ["forgejo", "obsidian", "movie-planner"]) {
    await expect(section(page, name).locator("[data-repo-row]").first()).toBeVisible();
  }
  const api = section(page, "forge-dashboard");
  await expect(api.getByText("API and SDKs", { exact: true })).toBeVisible();
  await expect(api.getByRole("list", { name: "SDKs for forge-dashboard" })).toBeVisible();
});

test("an API's card also holds the repos that joined it: hush-hush is one card of seven", async ({
  page,
}) => {
  await page.goto("/");
  const card = section(page, "hush-hush");
  await expect(card).toHaveCount(1);
  await expect(card.getByText("API and SDKs", { exact: true })).toBeVisible();
  await expect(card.locator("[data-group-count]")).toHaveText("7 repos");
  for (const name of ["hush-hush-cli", "hush-hush-action", "hush-hush-go"]) {
    await expect(card.locator(`[data-repo-row][data-name="${name}"]`)).toHaveCount(1);
  }
  await expect(page.getByRole("heading", { level: 2, name: "hush-hush", exact: true })).toHaveCount(
    1,
  );
  await page.getByLabel("Filter repositories by name").fill("hush-hush-c");
  await expect(card.locator("[data-group-count]")).toHaveText("1 of 7 shown");
});

test("a card says how many of its repos the filter leaves, and goes when none match", async ({
  page,
}) => {
  await page.goto("/");
  const washy = section(page, "washy-washy");
  await page.getByLabel("Filter repositories by name").fill("washy-washy-web");
  await expect(washy.locator("[data-group-count]")).toHaveText("1 of 4 shown");
  await page.getByLabel("Filter repositories by name").fill("scaffold-go");
  await expect(washy).toBeHidden();
  await page.getByRole("button", { name: "Reset" }).first().click();
  await expect(washy.locator("[data-group-count]")).toHaveText("4 repos");
});

test("each repo's name links to its repo", async ({ page }) => {
  await page.goto("/");
  await expect(
    row(page, "forge-dashboard-sdk-go").getByRole("heading").getByRole("link"),
  ).toHaveAttribute("href", "https://github.com/alrayyes/forge-dashboard-sdk-go");
});

test("the Lighthouse pill and the coverage bar each say what they are", async ({ page }) => {
  await page.goto("/");
  const api = row(page, "hush-hush");
  const lighthouse = api.getByRole("link", { name: /^Lighthouse/ });
  await expect(lighthouse.locator("svg[aria-hidden='true']")).toHaveCount(1);
  await expect(lighthouse).toContainText(/\d+%/);
  await expect(lighthouse).toHaveAttribute("data-band", /^(green|amber|red)$/);
  const go = row(page, "forge-dashboard-sdk-go");
  const coverage = go.getByRole("link", { name: /^Coverage/ });
  await expect(coverage).toHaveAttribute(
    "href",
    "https://apis.ryankes.eu/forge-dashboard-sdk-go/reports/coverage/",
  );
  await expect(coverage).toContainText(/\d+%/);
});

test("a link's name says which repo it belongs to, and still starts with its visible text", async ({
  page,
}) => {
  await page.goto("/");
  const go = row(page, "forge-dashboard-sdk-go");
  await expect(go.getByRole("link", { name: /^Coverage .*forge-dashboard-sdk-go$/ })).toBeVisible();
});

test("this site's own row links its Lighthouse page and its Playwright report", async ({
  page,
}) => {
  await page.goto("/");
  const site = row(page, "alrayyes.github.io");
  await expect(site.locator("[data-tests-pill]")).toHaveAttribute(
    "href",
    "/reports/tests/playwright/index.html",
  );
  await expect(site.getByRole("link", { name: /^Lighthouse/ })).toHaveAttribute(
    "href",
    "/reports/alrayyes.github.io/lighthouse/",
  );
});

test("the intro is one sentence", async ({ page }) => {
  await page.goto("/");
  const text = (await page.locator("header p").first().innerText()).trim();
  expect(text.split(/[.!?](?:\s|$)/).filter(Boolean)).toHaveLength(1);
});

test("an API row keeps its OpenAPI spec, and its Docs open the generated pages", async ({
  page,
}) => {
  await page.goto("/");
  const hush = row(page, "hush-hush");
  await expect(hush.getByRole("link", { name: /^OpenAPI spec/ })).toBeVisible();
  await expect(hush.getByRole("link", { name: /^Docs/ })).toHaveAttribute(
    "href",
    "/docs/hush-hush/",
  );
  await page.goto("/docs/hush-hush/");
  await expect(page.locator("main").getByRole("link", { name: "API reference" })).toHaveAttribute(
    "href",
    "https://apis.ryankes.eu/hush-hush/docs/api/#description/introduction",
  );
});

test("a repo with no code API, and a repo with a guide of its own, both open generated Docs", async ({
  page,
}) => {
  await page.goto("/");
  for (const name of ["scaffold-go-api", "washy-washy-core"]) {
    await expect(row(page, name).getByRole("link", { name: /^Docs/ })).toHaveAttribute(
      "href",
      `/docs/${name}/`,
    );
  }
});

test("wiki, a Quartz fork with no pages of its own to publish, has no Docs button", async ({
  page,
}) => {
  await page.goto("/");
  await expect(row(page, "wiki").getByRole("link", { name: /^Docs/ })).toHaveCount(0);
});

test("this site's and forge-dashboard's rows link their component catalogue, no other row does", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    row(page, "alrayyes.github.io").getByRole("link", { name: /^Component catalogue/ }),
  ).toHaveAttribute("href", "/storybook/alrayyes-github-io/");
  await expect(
    row(page, "forge-dashboard").getByRole("link", { name: /^Component catalogue/ }),
  ).toHaveAttribute("href", "/storybook/forge-dashboard/");
  await expect(page.getByRole("link", { name: /^Component catalogue/ })).toHaveCount(2);
});

test("a repo with a public site links it from its row, no other row does", async ({ page }) => {
  await page.goto("/");
  for (const [name, href] of [
    ["tempus-fugit", "https://tempus-fugit.ryankes.eu/"],
    ["washy-washy-web", "https://washy-washy.ryankes.eu/"],
    ["movie-planner-web", "https://movie-planner.ryankes.eu/"],
    ["wiki", "https://wiki.ryankes.eu/"],
  ] as const) {
    await expect(
      row(page, name).getByRole("link", { name: `Live site for ${name}`, exact: true }),
    ).toHaveAttribute("href", href);
  }
  await expect(page.getByRole("link", { name: /^Live site/ })).toHaveCount(4);
});

test("the filter narrows the repos, announces the count, and says when nothing matches", async ({
  page,
}) => {
  await page.goto("/");
  const filter = page.getByLabel("Filter repositories by name");
  const status = page.getByRole("status");
  const total = await page.locator("[data-repo-row]").count();
  await expect(status).toHaveText(`Showing ${total} of ${total} repositories`);

  await filter.fill("scaffold-go");
  await expect(page.locator("[data-repo-row]:visible")).toHaveCount(1);
  await expect(status).toHaveText(`Showing 1 of ${total} repositories`);
  await expect(page.getByRole("heading", { level: 2, name: "H", exact: true })).toBeHidden();

  await filter.fill("no-such-repo");
  await expect(page.locator("[data-repo-row]:visible")).toHaveCount(0);
  await expect(page.getByText("No matching repositories")).toBeVisible();

  await filter.fill("");
  await expect(status).toHaveText(`Showing ${total} of ${total} repositories`);
});

test("the kind chips filter by API, SDK, Scaffold or Other", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Scaffold", exact: true }).click();
  await expect(page.getByRole("button", { name: "Scaffold", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const kinds = await page
    .locator("[data-repo-row]:visible")
    .evaluateAll((rows) => rows.map((el) => (el as HTMLElement).dataset.kind));
  expect(kinds.length).toBeGreaterThan(0);
  expect(new Set(kinds)).toEqual(new Set(["Scaffold"]));

  await page.getByRole("button", { name: "All", exact: true }).click();
  expect(await page.locator("[data-repo-row]:visible").count()).toBeGreaterThan(kinds.length);
});

test("each row shows its README badges in order, each linking out, with the badge's label as alt text", async ({
  page,
}) => {
  await page.goto("/");
  const badges = page.getByRole("list", { name: "Badges for forge-dashboard", exact: true });
  const links = badges.getByRole("link");
  // The CI, coverage and licence badges are in the data but not in the strip.
  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute("href", /\/releases/);
  await expect(links.first().getByRole("img", { name: "release" })).toBeVisible();
  await expect(links.nth(1).getByRole("img")).toHaveAttribute("alt", "Go Reference");
});

test("the badges sit below the links, and a nested SDK row has its own", async ({ page }) => {
  await page.goto("/");
  const api = row(page, "forge-dashboard");
  const strip = api.getByRole("list", { name: "Badges for forge-dashboard", exact: true });
  const coverage = api.getByRole("link", { name: /^Coverage/ });
  const stripBox = await strip.boundingBox();
  const coverageBox = await coverage.boundingBox();
  expect(stripBox?.y ?? 0).toBeGreaterThan(coverageBox?.y ?? 0);
  await expect(
    row(page, "forge-dashboard-sdk-go").getByRole("list", {
      name: "Badges for forge-dashboard-sdk-go",
    }),
  ).toBeVisible();
});

test("a repo whose README has no badges gets no badge list", async ({ page }) => {
  await page.goto("/");
  await expect(row(page, "wiki").getByRole("list", { name: /^Badges for/ })).toHaveCount(0);
});

const ci = (page: import("@playwright/test").Page) => page.getByLabel("CI", { exact: true });
const licence = (page: import("@playwright/test").Page) =>
  page.getByLabel("Licence", { exact: true });
const visible = (page: import("@playwright/test").Page) => page.locator("[data-repo-row]:visible");
// The rows that match themselves: an API stays visible while one of its SDKs
// matches, so a visible row with a visible SDK under it is only a parent.
const matching = (page: import("@playwright/test").Page) =>
  visible(page).evaluateAll((rows) =>
    rows
      .filter((el) => !el.parentElement?.querySelector(":scope > ul [data-repo-row]:not([hidden])"))
      .map((el) => (el as HTMLElement).dataset),
  );

test("the CI filter offers only Any, Passing and Failing", async ({ page }) => {
  await page.goto("/");
  await expect(ci(page).locator("option")).toHaveText(["Any", "Passing", "Failing"]);
});

test("the CI filter narrows to repos whose latest CI run passed, or failed", async ({ page }) => {
  await page.goto("/");
  const total = await visible(page).count();

  await ci(page).selectOption("Passing");
  const passing = (await matching(page)).map((data) => data.ciStatus);
  expect(passing.length).toBeGreaterThan(0);
  expect(new Set(passing)).toEqual(new Set(["passing"]));
  await expect(visible(page).first()).toBeVisible();

  await ci(page).selectOption("Failing");
  const failing = (await matching(page)).map((data) => data.ciStatus);
  expect(failing.every((status) => status === "failing")).toBe(true);
  await expect(page.getByRole("status")).toHaveText(
    new RegExp(`^Showing ${failing.length} of ${total} repositories`),
  );

  await ci(page).selectOption("Any");
  await expect(visible(page)).toHaveCount(total);
});

test("a row says whether its CI passed, in words and an icon, not colour alone", async ({
  page,
}) => {
  await page.goto("/");
  const label = row(page, "forge-dashboard").locator("[data-ci-status-label]");
  await expect(label).toHaveText(/^CI passing$/i);
  await expect(label.locator("svg[aria-hidden='true']")).toHaveCount(1);
  await expect(row(page, "forge-dashboard")).toHaveAttribute("data-ci-status", "passing");
  await expect(row(page, "wiki").locator("[data-ci-status-label]")).toHaveCount(0);
  await expect(row(page, "wiki")).toHaveAttribute("data-ci-status", "unknown");
});

test("the page says when the CI status was read", async ({ page }) => {
  await page.goto("/");
  const stamp = page.locator("time[data-ci-checked]");
  await expect(stamp).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}T/);
  await expect(page.getByText(/^CI status read /)).toBeVisible();
});

test("every row shows its licence as text, matching the filter, and No licence where it has none", async ({
  page,
}) => {
  await page.goto("/");
  const rows = page.locator("[data-repo-row]");
  const pairs = await rows.evaluateAll((all) =>
    all.map((el) => ({
      data: (el as HTMLElement).dataset.license,
      shown: el.querySelector("[data-licence]")?.textContent?.trim(),
    })),
  );
  expect(pairs.length).toBeGreaterThan(10);
  for (const { data, shown } of pairs) {
    expect(shown).toBe(data === "Unlicensed" ? "No licence" : data);
  }
  // The README's licence badge would show it twice.
  await expect(page.getByRole("img", { name: /^licen[cs]e/i })).toHaveCount(0);
});

test("the licence wraps under a long name on a narrow card and leaves the columns alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/");
  const long = row(page, "linkwarden-obsidian-sync");
  const licence = long.locator("[data-licence]");
  await expect(licence).toBeVisible();
  const columns = long.getByRole("list", { name: "Status and links for linkwarden-obsidian-sync" });
  const before = await columns.boundingBox();
  const name = await long
    .getByRole("link", { name: "linkwarden-obsidian-sync", exact: true })
    .boundingBox();
  const text = await licence.boundingBox();
  const card = await long.boundingBox();
  // Under the name, not beside it, and inside the card.
  expect(text?.y ?? 0).toBeGreaterThanOrEqual((name?.y ?? 0) + (name?.height ?? 0) - 1);
  expect((text?.x ?? 0) + (text?.width ?? 0)).toBeLessThanOrEqual(
    (card?.x ?? 0) + (card?.width ?? 0) + 1,
  );
  // Hiding the licence leaves the status and links where they were.
  await page.addStyleTag({ content: "[data-licence]{display:none}" });
  const after = await columns.boundingBox();
  expect(before?.x).toBe(after?.x);
  expect(before?.width).toBe(after?.width);
});

test("the licence filter lists each licence in the data and narrows to the one chosen", async ({
  page,
}) => {
  await page.goto("/");
  await expect(licence(page).locator("option")).toHaveText([
    "Any",
    "AGPL-3.0",
    "GPL-3.0",
    "GPL-3.0-or-later",
    "MIT",
    "Unlicensed",
  ]);

  await licence(page).selectOption("MIT");
  const shown = (await matching(page)).map((data) => data.license);
  expect(shown.length).toBeGreaterThan(0);
  expect(new Set(shown)).toEqual(new Set(["MIT"]));
});

test("CI, licence, kind and text filters combine, and the count follows", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("status");
  const total = await page.locator("[data-repo-row]").count();

  await licence(page).selectOption("MIT");
  await ci(page).selectOption("Passing");
  await page.getByRole("button", { name: "SDK", exact: true }).click();
  await page.getByLabel("Filter repositories by name").fill("hush");
  const names = (await matching(page)).map((data) => data.name);
  expect(names.sort()).toEqual([
    "hush-hush-go",
    "hush-hush-node",
    "hush-hush-php",
    "hush-hush-python",
  ]);
  await expect(status).toHaveText(`Showing 4 of ${total} repositories`);
});

test("active filters show as removable chips, and Reset clears them all", async ({ page }) => {
  await page.goto("/");
  const active = page.getByRole("list", { name: "Active filters" });
  await expect(active).toBeHidden();

  await ci(page).selectOption("Passing");
  await licence(page).selectOption("GPL-3.0-or-later");
  await expect(active.getByRole("listitem")).toHaveText([
    /CI: Passing/,
    /Licence: GPL-3.0-or-later/,
  ]);

  await active.getByRole("button", { name: /Remove filter CI: Passing/ }).click();
  await expect(ci(page)).toHaveValue("Any");
  await expect(active.getByRole("listitem")).toHaveCount(1);

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(licence(page)).toHaveValue("Any");
  await expect(active).toBeHidden();
  await expect(visible(page)).toHaveCount(await page.locator("[data-repo-row]").count());
});

test("an empty result offers a Reset button", async ({ page }) => {
  await page.goto("/");
  await licence(page).selectOption("AGPL-3.0");
  await page.getByRole("button", { name: "Scaffold", exact: true }).click();
  await expect(page.getByText("No matching repositories")).toBeVisible();
  await page.locator("#directory-empty").getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText("No matching repositories")).toBeHidden();
  await expect(visible(page).first()).toBeVisible();
});

test("the badge links are at least 24px tall, and the new controls at least 36px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  for (const link of await row(page, "forge-dashboard")
    .getByRole("list", { name: "Badges for forge-dashboard", exact: true })
    .getByRole("link")
    .all()) {
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(24);
  }
  for (const control of [ci(page), licence(page)]) {
    expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(36);
  }
});

const unreported = [
  "bun-with-git",
  "cloudflare-wrangler",
  "deploy-ssh",
  "forge-dashboard-e2e-fixture",
  "hush-hush-action",
  "ltex-cli-plus",
  "scaffold-arch-package",
  "scaffold-deb-package",
  "scaffold-nix-package",
  "scaffold-rpm-package",
  "wiki",
];

test("every active repo is listed, including those that publish no reports", async ({ page }) => {
  await page.goto("/");
  for (const name of unreported) await expect(row(page, name)).toHaveCount(1);
  await expect(
    section(page, "Everything else").locator('[data-repo-row][data-name="alrayyes.github.io"]'),
  ).toHaveCount(1);
  await expect(row(page, "bun-with-git").getByRole("link", { name: /^Lighthouse/ })).toHaveCount(0);
  await expect(row(page, "bun-with-git").getByRole("link", { name: /^Test results/ })).toHaveCount(
    0,
  );
});

test("a repo with no reports still shows its badges and takes part in the filters", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    row(page, "bun-with-git").getByRole("list", { name: "Badges for bun-with-git" }),
  ).toBeVisible();
  await page.getByLabel("Filter repositories by name").fill("bun-with-git");
  await expect(visible(page)).toHaveCount(1);
});

test("the packaging templates sit in the Scaffolds section", async ({ page }) => {
  await page.goto("/");
  const group = section(page, "Scaffolds");
  for (const name of unreported.filter((name) => name.startsWith("scaffold-"))) {
    await expect(group.locator(`[data-repo-row][data-name="${name}"]`)).toHaveCount(1);
  }
});

test("the intro doesn't claim every repo publishes reports", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header p")).not.toContainText("that publishes");
});

test("a repo with no reports has no report page", async ({ page }) => {
  const response = await page.goto("/reports/bun-with-git/");
  expect(response?.status()).toBe(404);
});

test("a README's unlinked and reference-style badges show too", async ({ page }) => {
  await page.goto("/");
  // Its only badge is a CI one, which the strip leaves out.
  await expect(row(page, "bot-pr-watchdog").getByRole("list", { name: /^Badges for/ })).toHaveCount(
    0,
  );
  // tempus-fugit's only other badge is the licence, which the row prints as text.
  await expect(row(page, "tempus-fugit").getByRole("list", { name: /^Badges for/ })).toHaveCount(0);
  // form-handler's README badges are reference-style links, and its licence one isn't shown.
  const form = row(page, "form-handler").getByRole("list", { name: "Badges for form-handler" });
  const alts = await form
    .getByRole("img")
    .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("alt")));
  expect(alts).toEqual(["release", "image", "reference", "scorecard"]);
});

test("a pill goes straight to the report when the repo has one audited page", async ({ page }) => {
  await page.goto("/");
  // service-not-ready audits one page; forge-dashboard audits several.
  const one = row(page, "service-not-ready").locator("[data-lighthouse-badges]");
  await expect(one).toHaveAttribute("href", /\/503\.report\.html$/);
  const many = row(page, "forge-dashboard").locator("[data-lighthouse-badges]");
  await expect(many).toHaveAttribute("href", "/reports/forge-dashboard/lighthouse/");
});

test("no row has a Reports button, and the coverage bar never goes to a report page", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^Reports/ })).toHaveCount(0);
  const hrefs = await page
    .locator("a[href^='/reports/']")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  for (const href of hrefs) expect(href, href).not.toMatch(/^\/reports\/(?!coverage\/)[^/]+\/$/);
});

test("the Tests pill links straight to the runner's report or the per-suite page", async ({
  page,
}) => {
  await page.goto("/");
  // forge-dashboard has two JUnit files and no HTML report: the per-suite page.
  const suites = row(page, "forge-dashboard").locator("[data-tests-pill]");
  await expect(suites).toHaveAttribute("href", "/reports/forge-dashboard/tests/");
  // gwttr has one JUnit file: the page in its own tests folder.
  const one = row(page, "gwttr").locator("[data-tests-pill]");
  await expect(one).toHaveAttribute("href", "https://apis.ryankes.eu/gwttr/reports/tests/");
});

test("the Tests pill is green with the count, and says so in its name", async ({ page }) => {
  await page.goto("/");
  const pill = row(page, "hush-hush").locator("[data-tests-pill]");
  await expect(pill).toHaveAttribute("data-band", "green");
  await expect(pill).toContainText(/✓ [\d,]+/);
  await expect(pill).toContainText(/\d[\d,]* tests in hush-hush, all passing/);
});

test("raw files sit in a closed details with a download link and a format note", async ({
  page,
}) => {
  await page.goto("/");
  const details = row(page, "gwttr").locator("[data-raw-files]");
  await expect(details).not.toHaveAttribute("open", "");
  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open", "");
  const file = details.getByRole("link").first();
  await expect(file).toHaveAttribute("download", "");
  await expect(details.getByRole("link", { name: "JUnit XML" })).toHaveAttribute(
    "href",
    "https://github.com/testmoapp/junitxml",
  );
});

test("each row can be linked to by its id", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#repo-tempus-fugit")).toHaveCount(1);
});

test("an old /reports/<repo>/ URL lands on that repo's row", async ({ page }) => {
  await page.goto("/reports/hush-hush/");
  await page.waitForURL("**/#repo-hush-hush");
  await expect(page.locator("#repo-hush-hush")).toBeVisible();
});

test("the old report page asks to stay out of the index", async ({ request }) => {
  const html = await (await request.get("/reports/hush-hush/")).text();
  expect(html).toMatch(/<meta name="robots" content="noindex"/);
  expect(html).toMatch(/<link rel="canonical" href="[^"]*#repo-hush-hush"/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the whole list is there and the filter isn't", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator("[data-repo-row]:visible").count()).toBeGreaterThan(15);
    await expect(page.getByLabel("Filter repositories by name")).toBeHidden();
  });
});

test("an old /reports/ URL lands on the front page", async ({ page }) => {
  await page.goto("/reports/");
  await expect(page).toHaveURL(/:\d+\/$/);
});

test("the sitemap no longer lists the /reports/ page", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  expect(sitemap).toContain("<loc>https://apis.ryankes.eu/</loc>");
  expect(sitemap).not.toContain("<loc>https://apis.ryankes.eu/reports/</loc>");
});

test("every report page in the sitemap, redirects aside, is linked from the front page", async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  const listed = [...sitemap.matchAll(/<loc>https:\/\/apis\.ryankes\.eu(\/reports\/[^<]*)</g)]
    .map((match) => match[1] as string)
    .filter((path) => /\/(tests|lighthouse)\/$/.test(path));
  expect(listed.length).toBeGreaterThan(0);
  await page.goto("/");
  const linked = await page
    .locator("a[href^='/reports/']")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(listed.filter((path) => !linked.includes(path))).toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
  test(`the front page has no axe violations in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Repositories" })).toBeVisible();
    await expectNoAxeViolations(page);
  });
}

for (const scheme of ["light", "dark"] as const) {
  test(`the front page has no axe violations in ${scheme} mode with filters active`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await ci(page).selectOption("Passing");
    await licence(page).selectOption("GPL-3.0");
    await expect(page.getByRole("list", { name: "Active filters" })).toBeVisible();
    await expectNoAxeViolations(page);
  });
}

test("the front page fits a 360px screen without scrolling sideways, and its links are at least 24px tall", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  for (const link of await row(page, "alrayyes.github.io").getByRole("link").all()) {
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
  }
});

test("the grouped front page has no axe violations at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expectNoAxeViolations(page);
});

test("the stats strip shows counts that match the rows on the page", async ({ page }) => {
  await page.goto("/");
  const strip = page.locator('dl[aria-label="Directory summary"]');
  const total = await page.locator("[data-repo-row]").count();
  const sdks = await page.locator('[data-repo-row][data-kind="SDK"]').count();
  const apis = await page.locator('[data-repo-row][data-kind="API"]').count();
  await expect(strip.locator('[data-stat="Repositories"] dd')).toHaveText(String(total));
  await expect(strip.locator('[data-stat="APIs and SDKs"] dd')).toHaveText(`${apis} / ${sdks}`);
  await expect(strip.locator('[data-stat="CI passing"] dd')).toContainText(`of ${total}`);
  await expect(strip).not.toContainText(/coverage|refreshed/i);
});

test("pressing / focuses the name filter, except inside a field or with a modifier", async ({
  page,
}) => {
  await page.goto("/");
  const filter = page.getByLabel("Filter repositories by name");
  await page.locator("body").click();
  await page.keyboard.press("/");
  await expect(filter).toBeFocused();
  await expect(filter).toHaveValue("");
  await page.keyboard.type("a/b");
  await expect(filter).toHaveValue("a/b");
  await filter.blur();
  await page.keyboard.press("Control+/");
  await expect(filter).not.toBeFocused();
});

test("every API, SDK and other repo in the data has a row, reports or not", async ({ page }) => {
  const { apis } = JSON.parse(readFileSync("src/data/apis.json", "utf8")) as {
    apis: { sdks: unknown[] }[];
  };
  const { repos } = JSON.parse(readFileSync("src/data/repos.json", "utf8")) as {
    repos: unknown[];
  };
  const expected = apis.length + apis.reduce((sum, api) => sum + api.sdks.length, 0) + repos.length;
  await page.goto("/");
  await expect(page.locator("[data-repo-row]")).toHaveCount(expected);
  await expect(
    page
      .getByRole("list", { name: "SDKs for hush-hush" })
      .locator('[data-repo-row][data-name="hush-hush-go"]'),
  ).toHaveCount(1);
});

test("the container image repos share one card", async ({ page }) => {
  await page.goto("/");
  const names = await section(page, "Container images")
    .locator("[data-repo-row]")
    .evaluateAll((rows) => rows.map((el) => el.getAttribute("data-name")));
  expect(names.sort()).toEqual([
    "bun-with-git",
    "cloudflare-wrangler",
    "deploy-ssh",
    "ltex-cli-plus",
    "release-watch",
  ]);
});

test("repo rows skip rendering work until they near the viewport", async ({ page }) => {
  await page.goto("/");
  const values = await page
    .locator("[data-repo-row]")
    .evaluateAll((rows) =>
      rows.map((el) => getComputedStyle(el.closest("li") as HTMLElement).contentVisibility),
    );
  expect(values.length).toBeGreaterThan(0);
  expect(new Set(values)).toEqual(new Set(["auto"]));
});

test("OpenAPI spec and component catalogue are text links, Docs is a button", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const api = row(page, "forge-dashboard");
  for (const name of [/^OpenAPI spec/, /^Component catalogue/]) {
    const link = api.getByRole("link", { name });
    expect(await link.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("0px");
  }
  for (const name of [/^Docs/]) {
    const button = api.getByRole("link", { name });
    expect(await button.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("1px");
    expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(36);
  }
});

test("badges show in colour without the CI and coverage ones, and the CI status sits to the right of the name", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const api = row(page, "hush-hush");
  const strip = api.getByRole("list", { name: "Badges for hush-hush", exact: true });
  const badge = strip.locator("img").first();
  expect(await badge.evaluate((el) => getComputedStyle(el).filter)).not.toContain("grayscale");
  expect(await badge.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(strip.getByRole("img", { name: "CI", exact: true })).toHaveCount(0);
  await expect(strip.getByRole("img", { name: "Codecov", exact: true })).toHaveCount(0);
  await expect(strip.getByRole("img", { name: "release", exact: true })).toHaveCount(1);
  const status = await api.locator("[data-ci-status-label]").boundingBox();
  const name = await api.getByRole("heading").boundingBox();
  const box = await api.boundingBox();
  expect(status?.y ?? 0).toBeGreaterThanOrEqual(box?.y ?? 0);
  expect((status?.y ?? 0) + (status?.height ?? 0)).toBeLessThanOrEqual(
    (box?.y ?? 0) + (box?.height ?? 0),
  );
  expect(status?.x ?? 0).toBeGreaterThan((name?.x ?? 0) + (name?.width ?? 0));
});

test("the front page has no Lighthouse average tile, and this site's row has its scores", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('[data-stat="Lighthouse"]')).toHaveCount(0);
  await expect(
    row(page, "alrayyes.github.io").getByRole("link", { name: /^Lighthouse/ }),
  ).toBeVisible();
});

test("a Groups nav links each group's heading, and a hidden group's link hides", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Groups" });
  const headings = page.locator("[data-group-section] h2");
  const links = nav.locator("a");
  await expect(links).toHaveCount(await headings.count());
  for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))) {
    await expect(page.locator(`h2[id="${href?.slice(1)}"]`)).toHaveCount(1);
  }
  const first = links.first();
  const id = (await first.getAttribute("href"))?.slice(1) ?? "";
  await first.click();
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  await page.getByLabel("Filter repositories by name").fill("scaffold-go-api");
  await expect(nav.getByRole("link", { name: "Scaffolds" })).toBeVisible();
  await expect(links.first()).toBeHidden();
  await page.getByLabel("Filter repositories by name").fill("");
  await expect(links.first()).toBeVisible();
});

test("a repo row shows its lowest Lighthouse score as a number only, and one without reports shows none", async ({
  page,
}) => {
  await page.goto("/");
  const pill = row(page, "forge-dashboard").locator("[data-lighthouse-badges]");
  await expect(pill).toBeVisible();
  await expect(pill).toContainText(/\d+%/);
  const shown = await pill.evaluate((a) =>
    [...a.childNodes]
      .filter((n) => n.nodeType === 3 || getComputedStyle(n as Element).position !== "absolute")
      .map((n) => n.textContent)
      .join(""),
  );
  expect(shown).toMatch(/\d+%/);
  expect(shown).not.toMatch(/Perf|A11y|Practices|SEO|agentic/i);
  await expect(pill).toHaveAttribute("title", /^Lowest: /);
  await expect(pill).toHaveAccessibleName(
    /lowest score of forge-dashboard: .*(Good|Needs improvement|Poor)/,
  );
  const { repos } = JSON.parse(readFileSync("src/data/lighthouse-scores.json", "utf8")) as {
    repos: Record<string, { scores: Record<string, number> }>;
  };
  const lowest = Math.min(...Object.values(repos["forge-dashboard"]?.scores ?? {}));
  await expect(pill).toContainText(`${lowest}%`);
  await expect(row(page, "hush-hush-go").locator("[data-lighthouse-badges]")).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test("a pill at 100 names no category, and an extra Lighthouse category never shows", async ({
  page,
}) => {
  await page.goto("/");
  // scaffold-astro-site scores 100 in all four, plus a 0 in agentic-browsing.
  const pill = row(page, "scaffold-astro-site").locator("[data-lighthouse-badges]");
  await expect(pill).toContainText("100%");
  await expect(pill).not.toHaveAttribute("title", /.+/);
  const name = (await pill.evaluate((el) => el.textContent ?? "")).replace(/\s+/g, " ");
  expect(name).not.toMatch(/agentic|Performance|Accessibility|Best practices|SEO|lowest/i);
});

for (const width of [1280, 768]) {
  test(`every Lighthouse pill's text fits its column at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const pills = page.locator("[data-lighthouse-badges]");
    expect(await pills.count()).toBeGreaterThan(3);
    const overflowing = await pills.evaluateAll((all) =>
      all
        .filter((a) => {
          const box = a.getBoundingClientRect();
          // Only what's on screen: sr-only spans are absolutely positioned.
          const shown = [...a.childNodes].filter(
            (n) => n.nodeType === 3 || getComputedStyle(n as Element).position !== "absolute",
          );
          const rects = shown.flatMap((n) => {
            const r = document.createRange();
            r.selectNode(n);
            return [r.getBoundingClientRect()];
          });
          const inner = {
            left: Math.min(...rects.map((r) => r.left)),
            right: Math.max(...rects.map((r) => r.right)),
          };
          return inner.right > box.right + 0.5 || inner.left < box.left - 0.5;
        })
        .map((a) => a.closest("[data-repo-row]")?.getAttribute("data-name")),
    );
    expect(overflowing).toEqual([]);
  });
}

test("every repo row that links a Lighthouse report shows its score badges", async ({ page }) => {
  await page.goto("/");
  const rows = page
    .locator("[data-repo-row]")
    .filter({ has: page.getByRole("link", { name: /^Lighthouse/ }) });
  const names = await rows.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.name));
  expect(names).toEqual(
    expect.arrayContaining(["scaffold-astro-site", "service-not-ready", "tempus-fugit"]),
  );
  for (const name of names) {
    await expect(
      page.locator(`[data-repo-row][data-name="${name}"] [data-lighthouse-badges]`),
      `${name} has badges`,
    ).toHaveCount(1);
  }
});

test.describe("the fixed columns", () => {
  test("a row's CI, tests, coverage, Lighthouse and Docs sit in the same columns on every row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const columns = async (name: string) => {
      const list = row(page, name).getByRole("list", {
        name: `Status and links for ${name}`,
        exact: true,
      });
      const boxes = await list.locator(":scope > li").evaluateAll((items) => {
        // Measured from the row's right edge: a card's padding and an SDK's
        // indent move the whole row, never the columns within it.
        const edge = items[0]?.closest("[data-repo-row]")?.getBoundingClientRect().right ?? 0;
        return items.map((item) => Math.round(edge - item.getBoundingClientRect().left));
      });
      return boxes;
    };
    const full = await columns("forge-dashboard");
    const sparse = await columns("wiki");
    expect(full).toHaveLength(5);
    expect(sparse).toEqual(full);
  });

  test("the pills say what they are, and a missing value leaves its slot empty", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const api = row(page, "forge-dashboard");
    await expect(api.locator("[data-ci-status-label]")).toContainText(/passing|failing/i);
    await expect(api.getByRole("link", { name: /of lines covered/ })).toContainText("%");
    await expect(api.locator("[data-lighthouse-badges]")).toContainText("%");
    await expect(api.locator("[data-tests-pill]")).toContainText(/✓ \d+|\d+ failed/);
    const wiki = row(page, "wiki");
    await expect(wiki.getByRole("link", { name: /^Docs/ })).toHaveCount(0);
    await expect(wiki.locator("[data-tests-pill]")).toHaveCount(0);
  });

  test("the column header is hidden from screen readers and shows from 48rem only", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const headers = page.locator("[data-column-header]");
    expect(await headers.count()).toBeGreaterThan(2);
    for (const header of await headers.all()) {
      await expect(header).toHaveAttribute("aria-hidden", "true");
      await expect(header).toBeVisible();
      await expect(header).toContainText("Lighthouse");
    }
    await page.setViewportSize({ width: 390, height: 900 });
    for (const header of await headers.all()) await expect(header).toBeHidden();
  });

  test("a Lighthouse pill's name contains its visible text", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const pill = row(page, "forge-dashboard").locator("[data-lighthouse-badges]");
    const visible = (await pill.innerText()).replace(/\s+/g, " ").trim();
    const name = (await pill.evaluate((el) => el.textContent ?? "")).replace(/\s+/g, " ");
    for (const part of visible.split(" ")) expect(name).toContain(part);
  });

  test("below 48rem the columns become labelled pills and nothing scrolls sideways at 320", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/");
    const api = row(page, "forge-dashboard");
    await expect(api.locator("[data-ci-status-label]")).toContainText(/CI/);
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(fits).toBe(true);
  });

  test("every card is full width, the product and scaffold groups included", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const widths = await page
      .locator("[data-group-section]")
      .evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().width)));
    expect(widths.length).toBeGreaterThan(2);
    expect(new Set(widths).size).toBe(1);
  });
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 390, 768, 1280]) {
    test(`the fixed-column cards have no axe violations at ${width}px in ${scheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expectNoAxeViolations(page);
    });
  }
}
