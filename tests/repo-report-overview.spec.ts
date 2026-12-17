import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

// The seed data in src/data stands in for what the build reads: forge-dashboard-sdk-go
// publishes go tool cover's HTML, forge-dashboard two JUnit files, hush-hush one JUnit file,
// and the site its own LCOV file.
const card = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("region", { name });

test("the header says what the repo is written in and whether CI passes", async ({ page }) => {
  await page.goto("/reports/hush-hush/");
  await expect(page.getByText("Written in Go")).toBeVisible();
  await expect(page.getByText("✓ CI passing")).toBeVisible();
});

test("a folder of JUnit files is not an HTML report, so a repo with several gets the per-suite page", async ({
  page,
}) => {
  await page.goto("/reports/forge-dashboard/");
  const tests = card(page, "Tests");
  await expect(tests.getByRole("link", { name: /^Open test report/ })).toHaveCount(0);
  await expect(tests.getByRole("link", { name: /^Results per test suite/ })).toHaveAttribute(
    "href",
    "/reports/forge-dashboard/tests/",
  );
});

test("a repo with one JUnit file and no HTML report has no test button", async ({ page }) => {
  await page.goto("/reports/hush-hush/");
  const tests = card(page, "Tests");
  await expect(tests).toBeVisible();
  await expect(tests.getByRole("link")).toHaveCount(0);
});

test("the Tests card gives the total, the outcome and the time", async ({ page }) => {
  await page.goto("/reports/hush-hush/");
  await expect(card(page, "Tests")).toContainText(/\d[\d,]*\s*tests, all passing, in [\d.]+ s/);
});

test("a Go repo's Coverage card names go tool cover and opens the HTML report", async ({
  page,
}) => {
  await page.goto("/reports/forge-dashboard-sdk-go/");
  const coverage = card(page, "Coverage");
  await expect(coverage).toContainText("1%");
  await expect(coverage.getByRole("link", { name: "go tool cover" })).toHaveAttribute(
    "href",
    "https://go.dev/blog/cover",
  );
  await expect(coverage.getByRole("link", { name: /^Open coverage report/ })).toHaveAttribute(
    "href",
    "https://apis.ryankes.eu/forge-dashboard-sdk-go/reports/coverage/",
  );
});

test("a repo with Lighthouse reports gets score rings and a button to its Lighthouse page", async ({
  page,
}) => {
  await page.goto("/reports/hush-hush/");
  const lighthouse = card(page, "Lighthouse");
  await expect(lighthouse.getByRole("listitem")).toHaveCount(2);
  await expect(lighthouse).toContainText("Performance 100%, Good");
  await expect(lighthouse.getByRole("link", { name: /^Open Lighthouse reports/ })).toHaveAttribute(
    "href",
    "/reports/hush-hush/lighthouse/",
  );
});

test("a repo with no Lighthouse report has no Lighthouse card", async ({ page }) => {
  await page.goto("/reports/forge-dashboard-sdk-go/");
  await expect(card(page, "Lighthouse")).toHaveCount(0);
});

test("raw files come last, each with a line on its format, a link to the format, View and Download", async ({
  page,
}) => {
  await page.goto("/reports/hush-hush/");
  const raw = page.getByRole("region", { name: "Raw files" });
  const items = raw.getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("junit.xml");
  await expect(items.nth(0).getByRole("link", { name: "About JUnit XML" })).toHaveAttribute(
    "href",
    "https://github.com/testmoapp/junitxml",
  );
  await expect(items.nth(1)).toContainText("coverage.xml");
  await expect(items.nth(1).getByRole("link", { name: "About Cobertura" })).toBeVisible();
  const href = "https://apis.ryankes.eu/hush-hush/reports/tests/junit.xml";
  await expect(items.nth(0).getByRole("link", { name: /^View/ })).toHaveAttribute("href", href);
  await expect(items.nth(0).getByRole("link", { name: /^Download/ })).toHaveAttribute(
    "download",
    "",
  );
  // After every report card in the page, not before.
  const order = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-card]")];
    const rawSection = document.querySelector("[data-section='raw-files']");
    return cards.every(
      (c) => rawSection && c.compareDocumentPosition(rawSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
  expect(order).toBe(true);
});

test("a repo with an lcov.info lists it with a link to LCOV", async ({ page }) => {
  await page.goto("/reports/alrayyes.github.io/");
  const raw = page.getByRole("region", { name: "Raw files" });
  const lcov = raw.getByRole("listitem").filter({ hasText: "lcov.info" });
  await expect(lcov.getByRole("link", { name: "About LCOV" })).toHaveAttribute(
    "href",
    "https://github.com/linux-test-project/lcov",
  );
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 390, 768, 1280]) {
    test(`/reports/<repo>/ has no axe violations and no sideways scroll at ${width}px in ${scheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      for (const repo of ["hush-hush", "forge-dashboard-sdk-go", "alrayyes.github.io"]) {
        await page.goto(`/reports/${repo}/`);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoAxeViolations(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      }
    });
  }
}

test("this site's own Playwright report keeps its Open test report button", async ({ page }) => {
  await page.goto("/reports/alrayyes.github.io/");
  await expect(
    card(page, "Tests").getByRole("link", { name: /^Open test report/ }),
  ).toHaveAttribute("href", /\/reports\/tests\/playwright\/index\.html$/);
});

test("a Lighthouse category outside the four standard ones gets no score ring", async ({
  page,
}) => {
  // The seed gives scaffold-astro-site an agentic-browsing score of 0.
  await page.goto("/reports/scaffold-astro-site/");
  await expect(page.locator("main")).not.toContainText(/agentic/i);
});
