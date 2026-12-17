import { describe, expect, test } from "bun:test";
import { buildCoverage, lineCoverage, type Snapshot } from "./coverage-repos";

const cobertura = (attrs: string) =>
  `<?xml version="1.0"?><coverage ${attrs} version="1"><packages/></coverage>`;

describe("lineCoverage", () => {
  test("is the root's line-rate as a whole percentage", () => {
    expect(lineCoverage(cobertura('line-rate="0.8731"'))).toBe(87);
    expect(lineCoverage(cobertura('line-rate="1"'))).toBe(100);
    expect(lineCoverage(cobertura('line-rate="0.0123"'))).toBe(1);
  });

  test("is nothing for a missing or unreadable line-rate", () => {
    expect(lineCoverage(cobertura('lines-valid="4"'))).toBeUndefined();
    expect(lineCoverage(cobertura('line-rate="NaN"'))).toBeUndefined();
    expect(lineCoverage("not xml")).toBeUndefined();
  });

  test("is nothing when no lines were valid, so a repo with none shows no 0%", () => {
    expect(lineCoverage(cobertura('line-rate="0" lines-valid="0"'))).toBeUndefined();
  });
});

describe("buildCoverage", () => {
  const a = "https://apis.ryankes.eu/a/reports/coverage/coverage.xml";
  const b = "https://apis.ryankes.eu/b/reports/coverage/coverage.xml";
  const entries = [
    { name: "a", coverageXml: a },
    { name: "b", coverageXml: b },
  ];
  const pages =
    (served: Record<string, string>) =>
    async (url: string): Promise<string> => {
      if (!(url in served)) throw new Error(`404 ${url}`);
      return served[url] as string;
    };

  test("maps each repo to its percentage", async () => {
    const snapshot = await buildCoverage({
      entries,
      fetchText: pages({ [a]: cobertura('line-rate="0.5"'), [b]: cobertura('line-rate="0.9"') }),
    });
    expect(snapshot).toEqual({ repos: { a: 50, b: 90 } });
  });

  test("keeps a repo's previous value when its lookup fails", async () => {
    const previous: Snapshot = { repos: { a: 40, b: 10 } };
    const snapshot = await buildCoverage({
      entries,
      fetchText: pages({ [a]: cobertura('line-rate="0.5"') }),
      previous,
    });
    expect(snapshot).toEqual({ repos: { a: 50, b: 10 } });
  });

  test("writes nothing when every lookup fails", async () => {
    expect(await buildCoverage({ entries, fetchText: pages({}) })).toBeNull();
  });

  test("gives a repo with no valid lines no value, and doesn't reuse an old one", async () => {
    const snapshot = await buildCoverage({
      entries,
      fetchText: pages({
        [a]: cobertura('line-rate="0.5"'),
        [b]: cobertura('line-rate="0" lines-valid="0"'),
      }),
      previous: { repos: { b: 33 } },
    });
    expect(snapshot).toEqual({ repos: { a: 50 } });
  });
});
