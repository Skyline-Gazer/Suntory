import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

const CALLEE_WORKFLOWS = new Set([
	"qualification.yml",
	"biome.yml",
	"asset-provenance.yml",
]);

test("build.yml reusable workflow calls are dispatch or qualification only", () => {
	const build = parse(readFileSync(".github/workflows/build.yml", "utf8"));
	for (const [jobId, job] of Object.entries(build.jobs)) {
		if (!job.uses?.startsWith("./.github/workflows/")) continue;
		const callee = job.uses.replace("./.github/workflows/", "");
		assert.ok(
			CALLEE_WORKFLOWS.has(callee),
			`${jobId} calls unexpected ${callee}`,
		);
		if (callee === "qualification.yml") {
			assert.match(
				String(job.if ?? ""),
				/qualification_required|release_candidate/,
			);
		} else {
			assert.match(
				String(job.if ?? ""),
				/workflow_dispatch.*release_candidate/,
				`${jobId} must be RC dispatch-only`,
			);
		}
		assert.equal(job.with?.target_sha, "${{ needs.scope.outputs.target_sha }}");
	}
});

test("qualification.yml is workflow_call only with HEAD verification", () => {
	const qual = readFileSync(".github/workflows/qualification.yml", "utf8");
	const workflow = parse(qual);
	assert.deepEqual(Object.keys(workflow.on), ["workflow_call"]);
	assert.match(qual, /Verify HEAD matches target/);
	assert.match(qual, /SUNTORY_DEP_COMPAT_E2E/);
	assert.match(qual, /pnpm test:wp-l5-dep-compat/);
});

test("negative: build must not re-run asset provenance scan inside check job", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	assert.doesNotMatch(build, /check-asset-provenance\.mjs/);
	assert.doesNotMatch(build, /provenance-negative/);
});

test("obsolete standalone R8 playwright config stays removed", () => {
	assert.equal(existsSync("scripts/r8-playwright.config.mjs"), false);
});
