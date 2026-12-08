// L5-WP-11C TDD case 2 (Performance_Budget = B): product telemetry & gate.
//
// Drives scripts/perf-budget-gate.mjs (the exported pure functions):
//   - synthetic regression fixtures exceeding any frozen ceiling -> RED
//     (gate verdict fail, non-zero exit path);
//   - clean dev measurements inside every ceiling -> GREEN with the full
//     telemetry record (runner class, toolchain, cold/warm, determinism,
//     clock leaks);
//   - negative control: secret-looking env values are redacted from evidence.

import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateBudget, PERFORMANCE_BUDGET } from "./perf-budget-gate.mjs";

function cleanMeasurements(overrides = {}) {
	return {
		criticalCssGzBytes: 35_000,
		criticalCssMeasured: true,
		routerJsBytes: 0,
		routerCssDeltaGzBytes: 500,
		routerCssDeltaMeasured: true,
		postHtmlPostCount: 16,
		scale300BuildWallMs: 29_000,
		postHtmlMedianRawBytes: 45_000,
		postHtmlMaxRawBytes: 120_000,
		determinismDiffCount: 0,
		clockLeakCount: 0,
		...overrides,
	};
}

function failureVerdict(measurements) {
	const verdict = evaluateBudget(measurements);
	assert.equal(verdict.pass, false);
	assert.ok(verdict.failures.length > 0, "must name the exceeded ceiling");
	return verdict;
}

test("frozen ceilings match Performance_Budget = B", () => {
	assert.equal(PERFORMANCE_BUDGET.name, "B");
	assert.equal(PERFORMANCE_BUDGET.routerJsBytes, 0);
	assert.equal(PERFORMANCE_BUDGET.routerCssDeltaGzBytes, 1024);
	assert.equal(PERFORMANCE_BUDGET.criticalCssGzBytes, 35_000);
	assert.equal(PERFORMANCE_BUDGET.scale300BuildWallMs, 30_000);
	assert.equal(PERFORMANCE_BUDGET.postHtmlMedianRawBytes, 50_000);
	assert.equal(PERFORMANCE_BUDGET.postHtmlMaxRawBytes, 150_000);
	assert.equal(PERFORMANCE_BUDGET.determinismDiffCount, 0);
	assert.equal(PERFORMANCE_BUDGET.clockLeakCount, 0);
});

test("clean dev measurements pass every ceiling (GREEN)", () => {
	const verdict = evaluateBudget(cleanMeasurements());
	assert.equal(verdict.pass, true);
	assert.deepEqual(verdict.failures, []);
	assert.equal(verdict.measurements.criticalCssGzBytes, 35_000);
});

test("exceeding 35 KB gz critical CSS fails (RED)", () => {
	const verdict = failureVerdict(
		cleanMeasurements({ criticalCssGzBytes: 35_001 }),
	);
	assert.match(verdict.failures[0], /criticalCss/);
});

test("any router JS above 0 B fails (RED)", () => {
	failureVerdict(cleanMeasurements({ routerJsBytes: 1 }));
});

test("exceeding 1.0 KB gz router CSS delta fails (RED)", () => {
	failureVerdict(cleanMeasurements({ routerCssDeltaGzBytes: 1025 }));
});

test("exceeding 30 s scale-300 wall clock fails (RED)", () => {
	failureVerdict(cleanMeasurements({ scale300BuildWallMs: 30_001 }));
});

test("exceeding 50 KB median post HTML fails (RED)", () => {
	failureVerdict(cleanMeasurements({ postHtmlMedianRawBytes: 50_001 }));
});

test("exceeding 150 KB max post HTML fails (RED)", () => {
	failureVerdict(cleanMeasurements({ postHtmlMaxRawBytes: 150_001 }));
});

test("any determinism diff fails (RED, strict mode)", () => {
	const verdict = failureVerdict(
		cleanMeasurements({ determinismDiffCount: 1 }),
	);
	assert.match(verdict.failures[0], /determinismDiffCount/);
});

test("any clock leak fails (RED, strict mode)", () => {
	const verdict = failureVerdict(cleanMeasurements({ clockLeakCount: 1 }));
	assert.match(verdict.failures[0], /clockLeakCount/);
});

test("telemetry mode reports non-zero determinism/clock-leak without failing", () => {
	const verdict = evaluateBudget(
		cleanMeasurements({ determinismDiffCount: 30, clockLeakCount: 1 }),
		{ strictDeterminism: false },
	);
	assert.equal(verdict.pass, true);
	assert.equal(verdict.telemetry.determinismDiffCount, 30);
	assert.equal(verdict.telemetry.clockLeakCount, 1);
	assert.equal(verdict.strictDeterminism, false);
});

test("telemetry cannot mask a size-ceiling failure (exit-honesty contract)", () => {
	// Sourcery review finding, PR #117: `--telemetry` suspends only the
	// determinism/clock rows. A verdict failing a size ceiling must carry
	// that failure in telemetry mode too, so the CLI's suspension check
	// (`telemetrySuspensions.length === failures.length`) sees a
	// non-suspended failure and exits 1. This pins the evaluateBudget half
	// of that contract: a size failure survives into telemetry verdicts.
	const verdict = evaluateBudget(
		cleanMeasurements({
			determinismDiffCount: 30,
			clockLeakCount: 1,
			criticalCssGzBytes: 58_549,
		}),
		{ strictDeterminism: false },
	);
	assert.equal(verdict.pass, false, "size failure must fail in telemetry mode");
	assert.equal(verdict.failures.length, 1);
	assert.match(verdict.failures[0], /criticalCssGzBytes/);
});

test("telemetry mode still fails closed on missing determinism data", () => {
	const measurements = cleanMeasurements();
	delete measurements.determinismDiffCount;
	const verdict = evaluateBudget(measurements, { strictDeterminism: false });
	assert.equal(verdict.pass, false);
	assert.match(verdict.failures[0], /determinismDiffCount.*missing/);
});

test("ceilings are inclusive: exactly-at-ceiling passes", () => {
	const verdict = evaluateBudget(
		cleanMeasurements({
			criticalCssGzBytes: 35_000,
			routerCssDeltaGzBytes: 1024,
			scale300BuildWallMs: 30_000,
			postHtmlMedianRawBytes: 50_000,
			postHtmlMaxRawBytes: 150_000,
		}),
	);
	assert.equal(verdict.pass, true);
});

test("missing measurement dimensions fail closed (RED)", () => {
	const verdict = evaluateBudget({ criticalCssGzBytes: 35_000 });
	assert.equal(verdict.pass, false);
	assert.match(verdict.failures[0], /missing|absent/i);
});

test("negative control: redaction strips secret-shaped strings from evidence", () => {
	const verdict = evaluateBudget(cleanMeasurements(), {
		runnerClass: "ubuntu-latest-4vcpu",
		labels: { token: "ghp_s3cr3tvalue1234567890" },
	});
	assert.equal(
		JSON.stringify(verdict).includes("ghp_s3cr3tvalue1234567890"),
		false,
	);
});

test("verdict records the toolchain and runner class when supplied", () => {
	const verdict = evaluateBudget(cleanMeasurements(), {
		runnerClass: "ubuntu-latest-4vcpu",
		toolchain: { node: "22.14.0", astro: "7.4.14" },
	});
	assert.equal(verdict.context.runnerClass, "ubuntu-latest-4vcpu");
	assert.equal(verdict.context.toolchain.astro, "7.4.14");
});

// ---------------------------------------------------------------------------
// Fail-closed completeness (Sourcery review findings, PR #117)
// ---------------------------------------------------------------------------

test("empty dist (zero post pages) fails closed instead of passing as zero", () => {
	const verdict = failureVerdict(
		cleanMeasurements({ postHtmlPostCount: 0, postCount: 0 }),
	);
	assert.ok(
		verdict.failures.some((failure) => failure.includes("no post pages")),
	);
});

test("unmeasured router CSS delta fails closed (no silent zero)", () => {
	const verdict = failureVerdict(
		cleanMeasurements({
			routerCssDeltaGzBytes: 0,
			routerCssDeltaMeasured: false,
		}),
	);
	assert.ok(
		verdict.failures.some((failure) => failure.includes("not found in dist")),
	);
});

test("dist with no stylesheet references fails closed (no silent zero CSS)", () => {
	// Sourcery review finding, PR #117: zero <link rel=stylesheet> refs is
	// missing render-blocking CSS data, not a 0-byte budget win.
	const verdict = failureVerdict(
		cleanMeasurements({
			criticalCssGzBytes: 0,
			criticalCssMeasured: false,
		}),
	);
	assert.ok(
		verdict.failures.some((failure) =>
			failure.includes("no stylesheet references found in dist"),
		),
	);
});

test("missing postHtmlPostCount fails closed", () => {
	const measurements = cleanMeasurements();
	delete measurements.postHtmlPostCount;
	const verdict = evaluateBudget(measurements);
	assert.equal(verdict.pass, false);
	assert.ok(
		verdict.failures.some((failure) => failure.includes("postHtmlPostCount")),
	);
});

test("minified router CSS rules are measured without marker comments", async () => {
	const { measureRouterCssDelta } = await import("./perf-budget-gate.mjs");
	const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import(
		"node:fs"
	);
	const { tmpdir } = await import("node:os");
	const path = await import("node:path");
	const root = mkdtempSync(path.join(tmpdir(), "suntory-gate-minified-"));
	try {
		mkdirSync(path.join(root, "_astro"), { recursive: true });
		// esbuild-minified transition.css: comments stripped, rules intact.
		writeFileSync(
			path.join(root, "_astro", "MainGridLayout.css"),
			"body{margin:0}@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:160ms}",
		);
		const delta = measureRouterCssDelta(root);
		assert.equal(delta.measured, true);
		assert.ok(delta.bytes > 0, "minified router rules must be measured");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
