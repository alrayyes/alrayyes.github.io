import { expect, test } from "bun:test";
import { coveragePill } from "./repoColumns";

test("coverage bands: 80 and over green, 50 and over amber, 0 is red, none is none", () => {
  expect(coveragePill(undefined)).toBeUndefined();
  expect(coveragePill(100)).toBe("green");
  expect(coveragePill(80)).toBe("green");
  expect(coveragePill(79)).toBe("amber");
  expect(coveragePill(50)).toBe("amber");
  expect(coveragePill(49)).toBe("red");
  expect(coveragePill(0)).toBe("red");
});
