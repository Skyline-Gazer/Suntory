import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CI_WORKFLOW = join(ROOT, ".github", "workflows", "ci.yml");
const LIGHTHOUSE_WORKFLOW = join(
	ROOT,
	".github",
	"workflows",
	"lighthouse.yml",
);

test("quality gate fails the job when Biome reports violations", () => {
	// F-36: continue-on-error swallowed the Biome exit code, so lint stayed
	// advisory forever. The step must be blocking.
	const workflow = parse(readFileSync(CI_WORKFLOW, "utf8"));
	const biomeStep = workflow.jobs.quality.steps.find(
		(step) => step.name === "Run Biome",
	);
	assert.ok(biomeStep, "quality job must run Biome");
	assert.equal(
		biomeStep["continue-on-error"],
		undefined,
		"Biome violations must fail the quality job",
	);
	assert.match(biomeStep.run, /biome ci \.\/src/);
});

test("Windows leg runs the full unit suite, not a hand-picked subset", () => {
	// F-41: only four named test files ran on Windows, hiding win32
	// regressions in every other process.platform-dependent suite.
	const workflow = parse(readFileSync(CI_WORKFLOW, "utf8"));
	const windowsJob = workflow.jobs["windows-paths"];
	assert.ok(windowsJob, "windows-paths job must exist");
	const runStep = windowsJob.steps.at(-1);
	assert.equal(runStep.run, 'node --test "tests/**/*.test.mjs"');
	assert.doesNotMatch(runStep.run, /\btests\/[\w-]+\.test\.mjs tests\//);
});

test("lighthouse budgets execute on a schedule and on dispatch", () => {
	const workflow = parse(readFileSync(LIGHTHOUSE_WORKFLOW, "utf8"));
	assert.ok(
		workflow.on && "workflow_dispatch" in workflow.on,
		"must support manual dispatch",
	);
	assert.ok(
		Array.isArray(workflow.on?.schedule) && workflow.on.schedule.length > 0,
		"must run on a schedule",
	);
	const runSteps = workflow.jobs.lighthouse.steps
		.map((step) => step.run)
		.filter(Boolean);
	assert.ok(
		runSteps.some((run) =>
			/lhci (?:collect|assert|autorun)|pnpm lighthouse/.test(run),
		),
		"must invoke lhci collect/assert or the pnpm lighthouse entry",
	);
});

