import { expect, test } from "@playwright/test";

test("the reports intro keeps a space before the front page link", async ({ page }) => {
  await page.goto("/reports/");
  const intro = page.locator("main p", { hasText: "Every repo's reports" });
  await expect(intro).toHaveText(/listed on the front page, A to Z/);
});

// reports.tests points at a folder for these repos, so the JUnit file the folder
// holds has to come from the build's own read of it (scripts/tests-repos.ts).
for (const repo of ["forge-dashboard-sdk-go", "scaffold-astro-site", "washy-washy-web"]) {
  test(`${repo}'s report page links the JUnit files in its tests folder`, async ({ page }) => {
    await page.goto(`/reports/${repo}/tests/`);
    const link = page.locator(
      `a[href^="https://apis.ryankes.eu/${repo}/reports/tests/"][href$=".xml"]`,
    );
    await expect(link.first()).toBeAttached();
  });
}
