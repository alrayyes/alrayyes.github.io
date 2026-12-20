import { expect, test } from "bun:test";
import config from "../playwright.config";

// A spec that leans on the machine's clock, zone or language passes on a
// runner and fails on a laptop.
test("browser tests run in a fixed time zone and locale", () => {
  expect(config.use?.timezoneId).toBe("UTC");
  expect(config.use?.locale).toBe("en-GB");
});

test("a test that only passes on retry fails the run on CI", async () => {
  const run = Bun.spawnSync(
    ["bun", "-e", 'console.log((await import("./playwright.config.ts")).default.failOnFlakyTests)'],
    { env: { ...process.env, CI: "1" } },
  );
  expect(run.stdout.toString().trim()).toBe("true");
});
