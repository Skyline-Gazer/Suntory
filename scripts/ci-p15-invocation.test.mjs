import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import {
	P15_NEGATIVE_CONTROL_RECEIPT,
	P15_VERIFY_COMMAND,
	removeQualificationStep,
	verifyP15IndependentBuildStep,
	verifyP15WorkflowWiring,
} from "./lib/ci-p15-wiring.mjs";

const build = readFileSync(".github/workflows/build.yml", "utf8");
const qualification = readFileSync(
	".github/workflows/qualification.yml",
	"utf8",
);

test("P-15 guarded dep-compat runs from qualification workflow_call, not frozen batch", () => {
	assert.doesNotMatch(build, /Run frozen package checks/);
	assert.doesNotMatch(build, /run_package_tests/);
	assert.match(qualification, /workflow_call/);
	assert.match(qualification, /pnpm test:wp-l5-dep-compat/);
	assert.match(qualification, /SUNTORY_DEP_COMPAT_E2E/);
	assert.match(build, /uses:\s*\.\/\.github\/workflows\/qualification\.yml/);
});

test("P-15 wiring verification GREEN on reviewed workflows", () => {
	const result = verifyP15WorkflowWiring({
		buildYaml: build,
		qualificationYaml: qualification,
	});
	assert.equal(result.ok, true);
	assert.equal(result.receipt.schema, P15_NEGATIVE_CONTROL_RECEIPT.schema);
	writeFileSync(
		join("receipts", "s154-r3", "p15-negative-controls.json"),
		`${JSON.stringify(P15_NEGATIVE_CONTROL_RECEIPT, null, 2)}\n`,
	);
});

test("P-15 verifier runs under plain node without dependency install", () => {
	const escaped = P15_VERIFY_COMMAND.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	assert.match(build, new RegExp(`run: ${escaped}`));
	const result = spawnSync(process.execPath, ["scripts/ci-p15-verify.mjs"], {
		cwd: process.cwd(),
		env: { ...process.env, NODE_OPTIONS: "" },
	});
	assert.equal(
		result.status,
		0,
		`${result.stderr?.toString() || result.stdout?.toString()}`,
	);
});

test("P-15 negative control: guard removal fails for intended reason", () => {
	const workflow = parse(build);
	delete workflow.jobs.qualification.if;
	const mutated = stringify(workflow);
	assert.throws(
		() =>
			verifyP15WorkflowWiring({
				buildYaml: mutated,
				qualificationYaml: qualification,
			}),
		(error) => error.code === "P15_GUARD_REMOVED",
	);
});

test("P-15 negative control: check removal fails for intended reason", () => {
	const mutated = stringify(
		removeQualificationStep(qualification, "WP-L5-DEP-COMPAT strict consumers"),
	);
	assert.doesNotMatch(mutated, /WP-L5-DEP-COMPAT strict consumers/);
	assert.doesNotMatch(mutated, /pnpm test:wp-l5-dep-compat/);
	assert.throws(
		() =>
			verifyP15WorkflowWiring({ buildYaml: build, qualificationYaml: mutated }),
		(error) => error.code === "P15_CHECK_REMOVED",
	);
});

test("P-15 negative control: independent verifier placement fails when removed", () => {
	const workflow = parse(build);
	workflow.jobs.build.steps = workflow.jobs.build.steps.filter(
		(step) =>
			step.name !== "Verify P-15 native qualification wiring (independent)",
	);
	const mutated = stringify(workflow);
	assert.throws(
		() => verifyP15IndependentBuildStep(mutated),
		(error) => error.code === "P15_INVOCATION_MISSING",
	);
});
