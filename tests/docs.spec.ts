import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

test("/docs/ has one card per repo with its page count", async ({ page }) => {
  await page.goto("/docs/");
  const cards = page.locator("main a[href^='/docs/']");
  expect(await cards.count()).toBeGreaterThan(20);
  await expect(page.locator(".sl-link-card", { hasText: "hush-hush-cli" }).first()).toContainText(
    /\d+ pages?\./,
  );
});

test("a repo's Overview has no README H1 or badge row and a deep page has its title", async ({
  page,
}) => {
  await page.goto("/docs/hush-hush-cli/");
  await expect(page.locator("main h1")).toHaveText("Overview");
  await expect(page.locator("main img[src*='badge.svg']")).toHaveCount(0);
  await page.goto("/docs/hush-hush-cli/tokens/");
  await expect(page.locator("main h1")).not.toHaveText("Overview");
});

test("a docs link to another file resolves to its generated route", async ({ page }) => {
  await page.goto("/docs/");
  const hrefs = await page.evaluate(() =>
    [...document.querySelectorAll("main a")].map((a) => a.getAttribute("href")),
  );
  expect(hrefs.every((href) => !href?.endsWith(".md"))).toBe(true);
});

test("search finds pages", async ({ page }) => {
  await page.goto("/docs/");
  await page.waitForLoadState("networkidle");
  await page.locator("button[data-open-modal]").first().click();
  const box = page.locator("dialog input[type=search], dialog input").first();
  await box.fill("restore");
  await expect(page.locator("dialog .pagefind-ui__result-link").first()).toBeVisible();
});

test("the front page's Docs button opens the generated pages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const docs = page.locator("#repo-hush-hush-cli").getByRole("link", { name: /^Docs/ });
  await expect(docs).toHaveAttribute("href", "/docs/hush-hush-cli/");
  await docs.click();
  await expect(page).toHaveURL(/\/docs\/hush-hush-cli\/$/);
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 390, 768, 1280]) {
    test(`the docs pages have no axe violations and no sideways scroll at ${width}px in ${scheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/docs/", "/docs/hush-hush-cli/", "/docs/hush-hush-cli/tokens/"]) {
        await page.goto(path);
        await expectNoAxeViolations(page);
        const fits = await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        );
        expect(fits).toBe(true);
      }
    });
  }
}
