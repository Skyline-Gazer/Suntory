import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import {
	EXCLUDED_STYLE_SPECS,
	listStyleRegressionSpecs,
} from "../scripts/ci/list-style-regression-specs.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const SITE_TESTS = join(ROOT, "tests", "site");
const WORKFLOW_PATH = join(ROOT, ".github", "workflows", "ci.yml");

test("style runner includes every applicable site spec and excludes local-only suites", () => {
	const discovered = readdirSync(SITE_TESTS)
		.filter((name) => name.endsWith(".spec.ts"))
		.sort();
	const expected = discovered.filter((name) => !EXCLUDED_STYLE_SPECS.has(name));

	assert.deepEqual(listStyleRegressionSpecs(), expected);
	assert.equal(expected.length, discovered.length - EXCLUDED_STYLE_SPECS.size);
	assert.ok(expected.includes("series.spec.ts"));
	assert.ok(expected.includes("taxonomy.spec.ts"));
	assert.ok(!expected.includes("comments.spec.ts"));
	assert.ok(!expected.includes("waline.spec.ts"));
});

test("excluded style specs stay referenced by name in the CI workflow", () => {
	// A spec removed from the style shards must still run somewhere; a name
	// that no workflow step mentions would silently never execute (F-71).
	const workflow = readFileSync(WORKFLOW_PATH, "utf8");
	for (const name of EXCLUDED_STYLE_SPECS) {
		assert.ok(
			workflow.includes(`tests/site/${name}`),
			`${name} is excluded from the style shards but never named in ci.yml`,
		);
	}
});

test("workflow runs four style shards and retains a stable aggregate check", () => {
	const workflow = parse(readFileSync(WORKFLOW_PATH, "utf8"));
	const matrix = workflow.jobs["style-tests"]?.strategy?.matrix?.shard;
	assert.deepEqual(matrix, ["1/4", "2/4", "3/4", "4/4"]);
	assert.equal(workflow.jobs.styles.name, "Style regressions");
	const styleSteps = workflow.jobs["style-tests"].steps;
	assert.ok(
		styleSteps.some((step) =>
			step.run?.includes("scripts/ci/run-style-regressions.sh"),
		),
		"style shards must run the regression runner",
	);
	// trace: retain-on-failure uploads are what keep failed-run traces
	// available; every Playwright job must have one. The action must be the
	// artifact uploader: actions/cache has no `name` input and `key` is
	// mandatory, so pointing the trace step at it silently drops every
	// recorded trace (and makes the upload step fail outright).
	for (const job of ["comment-tests", "style-tests", "music-tests"]) {
		const upload = (workflow.jobs[job]?.steps ?? []).find(
			(step) =>
				typeof step.uses === "string" &&
				step.uses.startsWith("actions/upload-artifact@"),
		);
		assert.ok(upload, `${job} must upload Playwright failure traces`);
		assert.equal(upload.if, "failure()");
		assert.equal(upload.with.path, "test-results/");
		assert.match(upload.with.name, /^playwright-traces-/);
		assert.equal(upload.with["retention-days"], 7);
	}
	assert.ok(
		workflow.jobs.styles.needs.includes("music-tests"),
		"styles guard must include the music-disabled fixture run",
	);
	// Preserve the core fixtures while allowing focused modes (for example,
	// `no-toc`) to be added without making this test brittle.
	const commentModes = workflow.jobs["comment-tests"].strategy.matrix.mode;
	assert.ok(Array.isArray(commentModes));
	for (const requiredMode of ["disabled", "waline", "twikoo"]) {
		assert.ok(
			commentModes.includes(requiredMode),
			`comment regression matrix must retain the ${requiredMode} fixture`,
		);
	}
	assert.equal(
		new Set(commentModes).size,
		commentModes.length,
		"comment regression matrix must not repeat a fixture",
	);
});
