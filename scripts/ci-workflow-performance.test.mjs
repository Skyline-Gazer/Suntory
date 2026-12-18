import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = join(ROOT, ".github/workflows/build.yml");
const workflow = parseYaml(readFileSync(workflowPath, "utf8"));

function jobSteps(jobName) {
	const steps = workflow.jobs?.[jobName]?.steps;
	assert.ok(Array.isArray(steps), `missing steps for job ${jobName}`);
	return steps;
}

function stepIndex(jobName, stepName) {
	const idx = jobSteps(jobName).findIndex((step) => step.name === stepName);
	assert.ok(idx >= 0, `missing step ${stepName} in ${jobName}`);
	return idx;
}

function pnpmSetupSteps() {
	return ["check", "build"].flatMap((job) =>
		jobSteps(job).filter((step) => step.name === "Setup pnpm"),
	);
}

test("check and build keep frozen install without pnpm store cache until trusted", () => {
	const setups = pnpmSetupSteps();
	assert.equal(setups.length, 2, "expected check and build pnpm setup steps");
	for (const step of setups) {
		assert.equal(
			step.with?.run_install,
			false,
			"pnpm setup keeps run_install false",
		);
	}
	const installSteps = ["check", "build"].flatMap((job) =>
		jobSteps(job).filter((step) => step.name === "Install dependencies"),
	);
	assert.equal(installSteps.length, 2);
	for (const step of installSteps) {
		assert.match(
			String(step.run ?? "").trim(),
			/^pnpm install --frozen-lockfile$/,
		);
	}
});

test("docs critical path uses shallow fetch only where full history is not required", () => {
	const scopeSteps = jobSteps("scope");
	const candidateCheckout = scopeSteps.find(
		(step) => step.name === "Checkout candidate revision",
	);
	const trustedCheckout = scopeSteps.find(
		(step) => step.name === "Checkout trusted policy revision",
	);
	assert.equal(candidateCheckout?.with?.["fetch-depth"], 0);
	assert.equal(
		trustedCheckout?.with?.["fetch-depth"],
		"${{ github.event_name == 'workflow_dispatch' && '0' || '1' }}",
	);

	const checkCheckout = jobSteps("check").find(
		(step) => step.name === "Checkout",
	);
	assert.equal(checkCheckout?.with?.["fetch-depth"], 1);

	const buildCheckout = jobSteps("build").find((step) =>
		String(step.uses ?? "").startsWith("actions/checkout@"),
	);
	assert.equal(buildCheckout?.with?.["fetch-depth"], 0);
	assert.equal(
		buildCheckout?.with?.ref,
		"${{ needs.scope.outputs.target_sha }}",
	);
});

test("Check job runs CI workflow performance guard suite", () => {
	const step = jobSteps("check").find(
		(step) => step.name === "Verify CI workflow performance guards",
	);
	assert.ok(step);
	const run = String(step.run ?? "");
	assert.match(run, /ci-workflow-performance\.test\.mjs/);
	assert.match(run, /dep-compat-consumer\.test\.mjs/);
});

test("package producers run after capture and before production build", () => {
	const captureIdx = stepIndex(
		"build",
		"Capture DEP-COMPAT P-15 execution context",
	);
	const frozenIdx = stepIndex(
		"build",
		"Run frozen package checks when applicable",
	);
	const packedIdx = stepIndex(
		"build",
		"Test multilingual feeds and sitemap from the packed theme",
	);
	const productionIdx = stepIndex("build", "Run Production Build");
	assert.ok(captureIdx < frozenIdx && frozenIdx < productionIdx);
	assert.ok(captureIdx < packedIdx && packedIdx < productionIdx);
});

test("pnpm setup must not enable store cache", () => {
	for (const step of pnpmSetupSteps()) {
		assert.notEqual(
			step.with?.cache,
			true,
			"unexpected pnpm store cache before trusted controls",
		);
	}
});

test("each build job step invokes pnpm build at most once", () => {
	for (const step of jobSteps("build")) {
		const run = String(step.run ?? "");
		const matches = run.match(/\bpnpm build\b/g) ?? [];
		assert.ok(matches.length <= 1, `step ${step.name} duplicates pnpm build`);
	}
});

test("Playwright steps in build job use explicit per-step scope guards", () => {
	const buildSteps = jobSteps("build");
	const playwrightSteps = buildSteps.filter((step) =>
		String(step.run ?? "").includes("playwright"),
	);

	assert.equal(
		playwrightSteps.length,
		6,
		"expected six Playwright run steps in build job",
	);

	for (const step of playwrightSteps) {
		assert.ok(
			typeof step.if === "string" && step.if.length > 0,
			`unguarded Playwright invocation in step ${step.name ?? "<unnamed>"}`,
		);
	}

	const qualifyingInstall = buildSteps.find(
		(step) => step.name === "Install Chromium for Playwright E2E tests",
	);
	assert.equal(
		qualifyingInstall?.if,
		"needs.scope.outputs.scope == 'qualifying'",
	);
	assert.match(
		String(qualifyingInstall?.run ?? ""),
		/playwright install --with-deps chromium/,
	);

	const routineInstall = buildSteps.find(
		(step) =>
			step.name ===
			"Install Chromium for Playwright E2E tests (routine product)",
	);
	assert.equal(routineInstall?.if, "needs.scope.outputs.scope == 'routine'");
	assert.match(
		String(routineInstall?.run ?? ""),
		/^pnpm exec playwright install chromium$/m,
	);

	const nonDocsGuarded = [
		"Verify Playwright inventory",
		"Validate Playwright inventory",
		"Run Playwright E2E, a11y, and disabled-burden suite",
	].map((name) => buildSteps.find((step) => step.name === name));
	for (const step of nonDocsGuarded) {
		assert.equal(step?.if, "needs.scope.outputs.scope != 'docs'");
	}

	const validateResults = buildSteps.find(
		(step) => step.name === "Validate Playwright execution results",
	);
	assert.equal(
		validateResults?.if,
		"always() && needs.scope.outputs.scope != 'docs'",
	);

	const docsReport = buildSteps.find(
		(step) => step.name === "Report non-applicable product checks",
	);
	assert.equal(docsReport?.if, "needs.scope.outputs.scope == 'docs'");
	assert.doesNotMatch(
		String(docsReport?.run ?? ""),
		/playwright/i,
		"docs scope reports non-applicable browser execution only",
	);
});

test("qualifying budget manifest uses production wall time without zero fallback", () => {
	const budgetStep = jobSteps("build").find(
		(step) => step.name === "Compare consecutive builds and performance budget",
	);
	assert.ok(budgetStep, "missing qualifying performance budget step");
	assert.equal(budgetStep.if, "needs.scope.outputs.scope == 'qualifying'");
	assert.equal(
		budgetStep.env?.FIRST_BUILD_WALL_MS,
		"${{ steps.production_build.outputs.wall_ms }}",
	);

	const run = String(budgetStep.run ?? "");
	assert.doesNotMatch(
		run,
		/\$\{FIRST_BUILD_WALL_MS:-0\}/,
		"budget manifest must fail closed when FIRST_BUILD_WALL_MS is unset",
	);
	assert.match(
		run,
		/"\$\{FIRST_BUILD_WALL_MS\}" "\$\{FIRST_BUILD_WALL_MS\}" "\$\(\(end - start\)\)" "\$\{FIRST_BUILD_WALL_MS\}"/,
		"scale300, demo, determinism probe separation, and first build wall time",
	);

	const productionBuild = jobSteps("build").find(
		(step) => step.name === "Run Production Build",
	);
	assert.equal(productionBuild?.id, "production_build");
	assert.equal(productionBuild?.if, "needs.scope.outputs.scope != 'docs'");
	assert.match(String(productionBuild?.run ?? ""), /\bpnpm build\b/);
	const productionRun = String(productionBuild?.run ?? "");
	assert.match(
		productionRun,
		/start=\$\(date \+%s%3N\)/,
		"production build records finite millisecond wall time",
	);
	assert.match(
		productionRun,
		/echo "wall_ms=\$\(\(end - start\)\)"/,
		"wall_ms must be a positive duration when build succeeds",
	);
	assert.match(String(run), /\bpnpm build\b/, "qualifying replay build");
	const pnpmBuildSteps = jobSteps("build").filter((step) =>
		/\bpnpm build\b/.test(String(step.run ?? "")),
	);
	assert.equal(
		pnpmBuildSteps.length,
		2,
		"exactly production build and qualifying replay invoke pnpm build",
	);
	assert.deepEqual(
		pnpmBuildSteps.map((step) => step.name),
		[
			"Run Production Build",
			"Compare consecutive builds and performance budget",
		],
	);
	assert.equal(
		pnpmBuildSteps.filter(
			(step) => step.if === "needs.scope.outputs.scope != 'docs'",
		).length,
		1,
		"routine and qualifying share one production build step",
	);

	const manifestEnv = budgetStep.env ?? {};
	assert.ok(Object.hasOwn(manifestEnv, "FIRST_BUILD_WALL_MS"));
	assert.match(
		String(manifestEnv.FIRST_BUILD_WALL_MS ?? ""),
		/^\$\{\{\s*steps\.production_build\.outputs\.wall_ms\s*\}\}$/,
	);

	assert.match(
		run,
		/FIRST_BUILD_WALL_MS.*=~.*\^\[1-9\]\[0-9\]\*\$/,
		"invalid or missing production wall time must fail closed",
	);

	assert.match(
		run,
		/node scripts\/perf-budget-gate\.mjs --dist dist --manifest budget-manifest\.json --telemetry/,
	);
});
