import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

type Hook = { jobs?: { name: string; run: string }[] };

const hooks = Bun.YAML.parse(
  readFileSync(new URL("../lefthook.yml", import.meta.url), "utf8"),
) as Record<string, Hook>;

const commands = Object.values(hooks).flatMap((hook) => hook.jobs?.map((job) => job.run) ?? []);

// A browser suite in a hook fails a push on a loaded machine. CI runs it.
test("no hook runs the browser suite", () => {
  expect(commands.filter((run) => /test:e2e|playwright|bun run test$/.test(run))).toEqual([]);
});
