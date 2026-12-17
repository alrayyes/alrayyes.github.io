import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

// forge-dashboard's seed in src/data/lighthouse-pages.json stands in for what the build reads.
const URL = "/reports/forge-dashboard/lighthouse/";

test("pages are a table, worst page first, with the average as the summary row", async ({
  page,
}) => {
  await page.goto(URL);
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toContainText(/^Average of \d+ pages/);
  const scores = await page.locator('tbody tr[data-row="page"] td:nth-child(2)').allInnerTexts();
  const numbers = scores.map((text) => Number.parseInt(text, 10));
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
});

test("each row links the page's HTML report and states the band in words", async ({ page }) => {
  await page.goto(URL);
  const first = page.locator('tbody tr[data-row="page"]').first();
  await expect(first.getByRole("link", { name: /full Lighthouse report/ })).toHaveAttribute(
    "href",
    /\/forge-dashboard\/reports\/lighthouse\/.+\.report\.html$/,
  );
  await expect(first).toContainText(/Good|Needs improvement|Poor/);
});

test("the table's scroll area has a name and the raw JSON files are in a collapsed list", async ({
  page,
}) => {
  await page.goto(URL);
  await expect(page.getByRole("region", { name: /Lighthouse scores for each page/ })).toBeVisible();
  const raw = page.locator('details[data-section="raw-files"]');
  await expect(raw).not.toHaveAttribute("open", "");
  await raw.locator("summary").click();
  await expect(raw.getByRole("link", { name: "Lighthouse viewer" })).toHaveAttribute(
    "href",
    "https://googlechrome.github.io/lighthouse/viewer/",
  );
  await expect(raw.getByRole("link", { name: /\.report\.json$/ }).first()).toHaveAttribute(
    "download",
    "",
  );
});

for (const width of [320, 390, 768, 1280]) {
  for (const scheme of ["light", "dark"] as const) {
    test(`the table has no axe violations and the page doesn't scroll sideways at ${width}px in ${scheme} mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(URL);
      await expect(page.getByRole("table")).toBeVisible();
      await expectNoAxeViolations(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
