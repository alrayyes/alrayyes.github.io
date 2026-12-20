import { expect, test } from "@playwright/test";

// reports.tests points at a folder for these repos, so the JUnit file the folder
// holds has to come from the build's own read of it (scripts/tests-repos.ts).
for (const repo of ["scaffold-astro-site", "washy-washy-web"]) {
  test(`${repo}'s report page links the JUnit files in its tests folder`, async ({ page }) => {
    await page.goto(`/reports/${repo}/tests/`);
    const link = page.locator(
      `a[href^="https://apis.ryankes.eu/${repo}/reports/tests/"][href$=".xml"]`,
    );
    await expect(link.first()).toBeAttached();
  });
}
