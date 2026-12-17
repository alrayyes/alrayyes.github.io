import { expect, test } from "bun:test";
import { coveragePill, testsPill } from "./repoColumns";

test("coverage bands: 80 and over green, 50 and over amber, 0 is red, none is none", () => {
  expect(coveragePill(undefined)).toBeUndefined();
  expect(coveragePill(100)).toBe("green");
  expect(coveragePill(80)).toBe("green");
  expect(coveragePill(79)).toBe("amber");
  expect(coveragePill(50)).toBe("amber");
  expect(coveragePill(49)).toBe("red");
  expect(coveragePill(0)).toBe("red");
});

test("is green with the count when nothing failed", () => {
  expect(testsPill({ tests: 363, failed: 0, errors: 0 }, "x")).toEqual({
    band: "green",
    label: "✓ 363",
    description: "363 tests in x, all passing",
  });
});

test("is red and counts errors with failures", () => {
  expect(testsPill({ tests: 40, failed: 2, errors: 1 }, "x")).toEqual({
    band: "red",
    label: "3 failed",
    description: "3 failed of 40 tests in x",
  });
});
