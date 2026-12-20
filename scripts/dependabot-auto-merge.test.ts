import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const WORKFLOW_PATH = resolve(import.meta.dir, "../.github/workflows/dependabot-auto-merge.yml");

describe("dependabot-auto-merge workflow", () => {
	test("gates auto-merge on pull_request.user.login and head.repo.full_name instead of github.actor", () => {
		const content = readFileSync(WORKFLOW_PATH, "utf8");
		const ifLines = content
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line.startsWith("if:"));

		expect(ifLines.length).toBeGreaterThan(0);
		const condition = ifLines.join(" ");
		expect(condition).not.toContain("github.actor");
		expect(condition).toContain("github.event.pull_request.user.login == 'dependabot[bot]'");
		expect(condition).toContain("github.event.pull_request.head.repo.full_name == github.repository");
	});
});
