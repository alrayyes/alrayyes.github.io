import { defineConfig, devices } from "@playwright/test";

// A fully static page with a single route and nothing dynamic on it — no
// wrangler/workerd stability concerns the way this account's other Astro
// sites have, so this serves the real build through `astro preview`.
// Not Astro's default 4321, same as scaffold-astro-site: other projects' dev
// servers sit there, and with reuseExistingServer Playwright would test
// whichever site answered first.
const PORT = 43210;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // A retry is a diagnostic: a test that needed one is named and fails.
  failOnFlakyTests: !!process.env.CI,
  reporter: process.env.CI
    ? [
        ["list"],
        ["junit", { outputFile: "playwright-report/junit.xml" }],
        // Published with the other reports; a subfolder, so it doesn't clear
        // junit.xml when it starts.
        ["html", { open: "never", outputFolder: "playwright-report/html" }],
      ]
    : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    // Fixed, so a spec can't pass or fail by where it runs.
    timezoneId: "UTC",
    locale: "en-GB",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `bun run build && bun run preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Astro 7's `preview` auto-detects an agent (Claude Code, CI runners
    // with certain env vars set) and silently daemonizes instead of
    // staying in the foreground — Playwright then sees the parent process
    // exit immediately and reports "exited early" even though the server
    // is actually still running in the background. This opts back into
    // foreground mode, which is what Playwright's own process management
    // expects.
    env: { ASTRO_PREVIEW_BACKGROUND: "1" },
  },
});
