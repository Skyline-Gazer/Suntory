#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED = new Map([
	[
		"routine",
		{
			count: 65,
			digest:
				"75fab415f90b23efb465077f98ad634acd2b62cd47dd91ffec699790713810da",
		},
	],
	[
		"qualifying",
		{
			count: 71,
			digest:
				"f175597e6a1c1383eb32911529b9f8e36707957ace690bae6ae7305773409899",
		},
	],
]);

function sha256(value) {
	return createHash("sha256").update(value).digest("hex");
}

function fail(message) {
	throw new Error(`playwright-report: ${message}`);
}

function collectCases(suites, output) {
	for (const suite of suites ?? []) {
		for (const spec of suite.specs ?? []) {
			for (const test of spec.tests ?? []) {
				if (
					typeof test.projectName !== "string" ||
					typeof spec.file !== "string" ||
					typeof spec.title !== "string"
				) {
					fail("case identity is missing project, file or title");
				}
				output.push(`${test.projectName}|${spec.file}|${spec.title}`);
			}
		}
		collectCases(suite.suites, output);
	}
}

export function verifyReport(
	report,
	{ mode, kind, expected = EXPECTED.get(mode) },
) {
	if (!expected) fail(`unknown mode ${mode}`);
	if (!["list", "results"].includes(kind)) fail(`unknown report kind ${kind}`);
	if (!report || typeof report !== "object") fail("report is not JSON");
	if (!Array.isArray(report.suites) || report.suites.length === 0) {
		fail("report has no suites");
	}
	if (Array.isArray(report.errors) && report.errors.length > 0) {
		fail("report contains runner errors");
	}
	const stats = report.stats;
	if (!stats || typeof stats !== "object") fail("report stats are missing");
	const cases = [];
	collectCases(report.suites, cases);
	const sorted = [...cases].sort();
	if (new Set(sorted).size !== sorted.length) {
		fail("report contains duplicate case identities");
	}
	const digest = sha256(`${sorted.join("\n")}\n`);
	if (sorted.length !== expected.count || digest !== expected.digest) {
		fail(`${mode} inventory mismatch: cases=${sorted.length} digest=${digest}`);
	}
	if (kind === "list") {
		if (
			stats.expected !== 0 ||
			stats.skipped !== expected.count ||
			stats.unexpected !== 0 ||
			stats.flaky !== 0
		) {
			fail(`list stats do not match an unexecuted ${mode} inventory`);
		}
	} else if (
		stats.expected !== expected.count ||
		stats.skipped !== 0 ||
		stats.unexpected !== 0 ||
		stats.flaky !== 0
	) {
		fail("execution stats do not show one successful attempt per case");
	}
	for (const suite of report.suites) {
		const inspect = (current) => {
			for (const spec of current.specs ?? []) {
				if (kind === "results" && spec.ok !== true) {
					fail(`spec did not pass: ${spec.file} :: ${spec.title}`);
				}
				for (const test of spec.tests ?? []) {
					const identity = `${test.projectName}|${spec.file}|${spec.title}`;
					if (kind === "list") {
						if (test.status !== "skipped" || test.results?.length !== 0) {
							fail(`list entry was executed or malformed: ${identity}`);
						}
						continue;
					}
					if (
						test.status !== "expected" ||
						test.results?.length !== 1 ||
						test.results[0]?.status !== "passed"
					) {
						fail(`case was missing, retried, skipped or failed: ${identity}`);
					}
				}
			}
			for (const child of current.suites ?? []) inspect(child);
		};
		inspect(suite);
	}
	return { count: sorted.length, digest };
}

const invoked = process.argv[1] ? resolve(process.argv[1]) : null;
if (invoked === fileURLToPath(import.meta.url)) {
	const [kind, mode, file] = process.argv.slice(2);
	try {
		if (!file)
			fail(
				"usage: verify-playwright-report.mjs <list|results> <routine|qualifying> <json-file>",
			);
		const report = JSON.parse(readFileSync(file, "utf8"));
		const result = verifyReport(report, { mode, kind });
		console.log(
			`playwright-report: ${mode} ${kind} cases=${result.count} digest=${result.digest}`,
		);
	} catch (error) {
		console.error(error.message);
		process.exitCode = 1;
	}
}
