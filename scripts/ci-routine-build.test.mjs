import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import {
	verifyQualificationTmpdir,
	verifyRoutineSingleBuildWiring,
} from "./lib/ci-routine-build-wiring.mjs";

const build = readFileSync(".github/workflows/build.yml", "utf8");
const qualification = readFileSync(
	".github/workflows/qualification.yml",
	"utf8",
);

test("qualification workflow wires writable TMPDIR for R9 consumers", () => {
	const result = verifyQualificationTmpdir(qualification);
	assert.deepEqual(result.errors, []);
	assert.equal(result.ok, true);
});

test("routine_product build path keeps one production build", () => {
	const result = verifyRoutineSingleBuildWiring(build);
	assert.deepEqual(result.errors, []);
	assert.equal(result.ok, true);
});

test("negative: routine budget rebuild is rejected", () => {
	const mutated = build.replace(
		"node scripts/perf-budget-gate.mjs --dist dist --manifest budget-manifest.json --telemetry\n      - name: Performance budget and determinism probe",
		"BASE_URL=/ pnpm build\n          node scripts/perf-budget-gate.mjs --dist dist --manifest budget-manifest.json --telemetry\n      - name: Performance budget and determinism probe",
	);
	const result = verifyRoutineSingleBuildWiring(mutated);
	assert.equal(result.ok, false);
	assert.match(result.errors.join("\n"), /must not rerun pnpm build/);
});

test("negative: qualification job-level TMPDIR is rejected", () => {
	const workflow = parse(qualification);
	workflow.jobs.qualify.env = { TMPDIR: "${{ runner.temp }}" };
	const mutated = stringify(workflow);
	const result = verifyQualificationTmpdir(mutated);
	assert.equal(result.ok, false);
	assert.match(result.errors.join("\n"), /job-level TMPDIR/);
});
