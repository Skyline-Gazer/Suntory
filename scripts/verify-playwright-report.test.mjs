import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { verifyReport } from "./verify-playwright-report.mjs";

const identity = "features|src/components/features/example.spec.ts|example";
const expected = {
	count: 1,
	digest: createHash("sha256").update(`${identity}\n`).digest("hex"),
};

function listReport({ projectName = "features" } = {}) {
	return {
		errors: [],
		stats: { expected: 0, skipped: 1, unexpected: 0, flaky: 0 },
		suites: [
			{
				specs: [
					{
						file: "src/components/features/example.spec.ts",
						title: "example",
						tests: [
							{
								projectName,
								results: [],
								status: "skipped",
							},
						],
					},
				],
			},
		],
	};
}

function resultReport() {
	return {
		errors: [],
		stats: { expected: 1, skipped: 0, unexpected: 0, flaky: 0 },
		suites: [
			{
				specs: [
					{
						file: "src/components/features/example.spec.ts",
						ok: true,
						title: "example",
						tests: [
							{
								projectName: "features",
								results: [{ status: "passed" }],
								status: "expected",
							},
						],
					},
				],
			},
		],
	};
}

test("GREEN: exact list and successful one-attempt result inventories pass", () => {
	assert.deepEqual(
		verifyReport(listReport(), {
			mode: "routine",
			kind: "list",
			expected,
		}),
		{ count: 1, digest: expected.digest },
	);
	assert.deepEqual(
		verifyReport(resultReport(), {
			mode: "routine",
			kind: "results",
			expected,
		}),
		{ count: 1, digest: expected.digest },
	);
});

test("RED: empty, errored, omitted, duplicate and wrong-project reports fail closed", () => {
	for (const mutate of [
		(report) => {
			report.suites = [];
		},
		(report) => {
			report.errors = [{ message: "runner failed" }];
		},
		(report) => {
			report.suites[0].specs = [];
		},
		(report) => {
			report.suites[0].specs.push(structuredClone(report.suites[0].specs[0]));
		},
		(report) => {
			report.suites[0].specs[0].tests[0].projectName = "wrong";
		},
	]) {
		const report = listReport();
		mutate(report);
		assert.throws(() =>
			verifyReport(report, {
				mode: "routine",
				kind: "list",
				expected,
			}),
		);
	}
});

test("RED: skipped, failed, retried and flaky execution results fail closed", () => {
	for (const mutate of [
		(report) => {
			const testResult = report.suites[0].specs[0].tests[0];
			testResult.status = "skipped";
			testResult.results = [];
		},
		(report) => {
			report.suites[0].specs[0].tests[0].results[0].status = "failed";
		},
		(report) => {
			report.suites[0].specs[0].tests[0].results.push({ status: "passed" });
		},
		(report) => {
			report.stats.flaky = 1;
		},
		(report) => {
			report.suites[0].specs[0].ok = false;
		},
	]) {
		const report = resultReport();
		mutate(report);
		assert.throws(() =>
			verifyReport(report, {
				mode: "routine",
				kind: "results",
				expected,
			}),
		);
	}
});
