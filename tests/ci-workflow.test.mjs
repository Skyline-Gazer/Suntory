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
	assert.match(
		runStep.run,
		/^node --test --test-concurrency=1 "tests\/\*\*\/\*\.test\.mjs"$/,
		"the Windows leg must run the whole suite, one test file at a time",
	);
});

test("unit suite runs one test file at a time", () => {
	// Node executes test files concurrently by default (one per core). Several
	// suites under tests/content/ drive scripts/content/config-overlay.mjs
	// against the tracked src/user/user-config.ts, so a parallel run lets one
	// file read another's residual overlay: 13 spurious failures on an 8-core
	// box, green when serialized.
	const workflow = parse(readFileSync(CI_WORKFLOW, "utf8"));
	const unitSteps = Object.entries(workflow.jobs).flatMap(([job, spec]) =>
		(spec.steps ?? [])
			.filter(
				(step) =>
					typeof step.run === "string" && step.run.includes("node --test"),
			)
			.map((step) => [job, step]),
	);
	assert.ok(
		unitSteps.length >= 2,
		"expected the diagnostics and Windows legs to run the unit suite",
	);
	for (const [job, step] of unitSteps) {
		assert.match(
			step.run,
			/--test-concurrency=1/,
			`the ${job} unit suite must not run test files concurrently`,
		);
	}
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

test("browser shards pin their dev server port instead of racing for 4321", () => {
	// F-7x flake: every shard started `astro dev --port 4321`, so when the port
	// was busy Astro fell back to a random port while Playwright still talked to
	// 4321 — i.e. whatever foreign dev server owned it. The port must come from
	// E2E_PORT, the runner must clear leftover background servers, and CI must
	// never reuse a server it did not start.
	const config = readFileSync(join(ROOT, "playwright.config.ts"), "utf8");
	assert.match(config, /process\.env\.E2E_PORT/);
	assert.match(config, /--port \$\{e2ePort\} --host/);
	assert.match(config, /baseURL: e2eOrigin/);
	assert.match(config, /url: e2eOrigin/);
	assert.match(config, /reuseExistingServer: !process\.env\.CI/);

	const shardScript = readFileSync(
		join(ROOT, "scripts", "ci", "run-style-regressions.sh"),
		"utf8",
	);
	assert.match(
		shardScript,
		/export E2E_PORT="\$\{E2E_PORT:-4321\}"/,
		"the shard runner must pass an explicit dev port to Playwright",
	);
	assert.match(
		shardScript,
		/astro dev stop/,
		"the shard runner must stop leftover background dev servers so the port is free",
	);

	const workflow = parse(readFileSync(CI_WORKFLOW, "utf8"));
	const steps = Object.values(workflow.jobs).flatMap((job) => job.steps ?? []);
	const shardStep = steps.find(
		(step) =>
			typeof step.run === "string" &&
			step.run.includes("scripts/ci/run-style-regressions.sh"),
	);
	assert.ok(
		shardStep,
		"style shards must run through the port-pinning shard script",
	);
});
