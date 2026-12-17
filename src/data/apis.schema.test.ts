import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dir, file), "utf8"));

const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(read("apis.schema.json"));

test("the catalogue matches its JSON Schema", () => {
  const ok = validate(read("apis.json"));
  expect(validate.errors ?? []).toEqual([]);
  expect(ok).toBe(true);
});

test("the schema rejects an API with no repo", () => {
  const broken = {
    apis: [{ name: "x", description: "y", spec: "https://example.com/s", sdks: [] }],
  };
  expect(validate(broken)).toBe(false);
  expect(validate.errors?.map((e) => e.params)).toContainEqual({ missingProperty: "repo" });
});

test("the schema rejects a docs link that isn't a URL", () => {
  const broken = {
    apis: [
      {
        name: "x",
        description: "y",
        repo: "https://example.com/r",
        spec: "https://example.com/s",
        sdks: [{ language: "Go", repo: "https://example.com/g", docs: "not a url" }],
      },
    ],
  };
  expect(validate(broken)).toBe(false);
  expect(validate.errors?.map((e) => e.instancePath)).toContain("/apis/0/sdks/0/docs");
});

const withReports = (reports: unknown) => ({
  apis: [
    {
      name: "x",
      description: "y",
      repo: "https://example.com/r",
      spec: "https://example.com/s",
      reports,
      license: "MIT",
      badges: [],
      sdks: [
        { language: "Go", repo: "https://example.com/g", reports, license: "MIT", badges: [] },
      ],
    },
  ],
});

test("the schema accepts the four report links on an API and an SDK", () => {
  const ok = validate(
    withReports({
      lighthouse: "https://apis.ryankes.eu/x/reports/lighthouse/",
      tests: "https://apis.ryankes.eu/x/reports/tests/unit.xml",
      coverage: "https://apis.ryankes.eu/x/reports/coverage/",
      coverageXml: "https://apis.ryankes.eu/x/reports/coverage/coverage.xml",
    }),
  );
  expect(validate.errors ?? []).toEqual([]);
  expect(ok).toBe(true);
});

test("testsXml is a list of https URLs, and nothing else", () => {
  const tests = "https://apis.ryankes.eu/x/reports/tests/";
  expect(validate(withReports({ tests, testsXml: [`${tests}unit.xml`, `${tests}e2e.xml`] }))).toBe(
    true,
  );
  expect(validate(withReports({ tests, testsXml: `${tests}unit.xml` }))).toBe(false);
  expect(validate(withReports({ tests, testsXml: ["http://apis.ryankes.eu/u.xml"] }))).toBe(false);
  expect(validate(withReports({ tests, testsXml: [] }))).toBe(false);
});

test("the schema rejects a report link that isn't https", () => {
  expect(validate(withReports({ coverageXml: "http://apis.ryankes.eu/c.xml" }))).toBe(false);
});

test("the schema rejects an unknown report key", () => {
  expect(validate(withReports({ mutation: "https://apis.ryankes.eu/m/" }))).toBe(false);
});

const badge = {
  kind: "ci",
  label: "CI",
  image: "https://github.com/x/r/actions/workflows/ci.yml/badge.svg",
  href: "https://github.com/x/r/actions/workflows/ci.yml",
};

const withBadges = (badges: unknown, license: unknown = "MIT") => ({
  apis: [
    {
      name: "x",
      description: "y",
      repo: "https://example.com/r",
      spec: "https://example.com/s",
      license,
      badges,
      sdks: [{ language: "Go", repo: "https://example.com/g", license, badges }],
    },
  ],
});

test("the schema accepts badges and a licence on an API and an SDK", () => {
  expect(validate(withBadges([badge]))).toBe(true);
  expect(validate(withBadges([]))).toBe(true);
});

test("the schema requires badges and a licence", () => {
  const { badges: _b, license: _l, ...bare } = withBadges([badge]).apis[0];
  expect(validate({ apis: [bare] })).toBe(false);
  expect(validate.errors?.map((e) => e.params)).toContainEqual({ missingProperty: "badges" });
  expect(validate.errors?.map((e) => e.params)).toContainEqual({ missingProperty: "license" });
});

test("the schema rejects a badge with an unknown kind", () => {
  expect(validate(withBadges([{ ...badge, kind: "vibes" }]))).toBe(false);
});

test("the schema rejects a badge image or link that isn't https", () => {
  expect(validate(withBadges([{ ...badge, image: "http://img.example.test/b.svg" }]))).toBe(false);
  expect(validate(withBadges([{ ...badge, href: "LICENSE" }]))).toBe(false);
});

test("the schema rejects a badge with no label, and an empty licence", () => {
  const { label: _label, ...unlabelled } = badge;
  expect(validate(withBadges([unlabelled]))).toBe(false);
  expect(validate(withBadges([badge], ""))).toBe(false);
});

test("every testsXml file sits under its entry's own tests folder", () => {
  type Entry = { reports?: { tests?: string; testsXml?: string[] }; sdks?: Entry[] };
  const flat = (e: Entry): Entry[] => [e, ...(e.sdks ?? []).flatMap(flat)];
  const entries = [
    ...read("apis.json").apis.flatMap(flat),
    ...read("repos.json").repos.flatMap(flat),
  ] as Entry[];
  const listed = entries.filter((e) => e.reports?.testsXml);
  expect(listed.length).toBeGreaterThan(0);
  for (const { reports } of listed) {
    expect(reports?.tests?.endsWith("/")).toBe(true);
    for (const file of reports?.testsXml ?? []) {
      expect(file.startsWith(reports?.tests ?? "\0")).toBe(true);
      expect(file.endsWith(".xml")).toBe(true);
    }
  }
});
