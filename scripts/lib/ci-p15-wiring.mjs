/**
 * Static P-15 wiring verifier for DEP-COMPAT v3.1 native qualification dependency.
 */

import { parse } from "yaml";

export const P15_NEGATIVE_CONTROL_RECEIPT = {
	schema: "suntory.ci.p15-negative-controls.v1",
	revision: 3,
	controls: [
		{
			id: "guard-removal",
			code: "P15_GUARD_REMOVED",
			description:
				"Removing the qualification applicability guard must fail wiring verification",
		},
		{
			id: "check-removal",
			code: "P15_CHECK_REMOVED",
			description:
				"Removing the guarded dep-compat invocation must fail wiring verification",
		},
		{
			id: "independent-placement",
			code: "P15_INVOCATION_MISSING",
			description:
				"Removing or moving the independent Build verifier must fail wiring verification",
		},
	],
};

export class P15WiringError extends Error {
	constructor(code, message) {
		super(message);
		this.name = "P15WiringError";
		this.code = code;
	}
}

function fail(code, message) {
	throw new P15WiringError(code, message);
}

function parseWorkflow(yaml, label) {
	try {
		return parse(yaml);
	} catch (error) {
		fail(
			"P15_INVOCATION_MISSING",
			`${label} YAML parse failed: ${error.message}`,
		);
	}
}

function buildJobSteps(buildYaml) {
	const workflow = parseWorkflow(buildYaml, "build.yml");
	const steps = workflow.jobs?.build?.steps;
	if (!Array.isArray(steps) || steps.length === 0) {
		fail("P15_INVOCATION_MISSING", "build job steps are missing");
	}
	return steps;
}

function qualifyJobSteps(qualificationYaml) {
	const workflow = parseWorkflow(qualificationYaml, "qualification.yml");
	const steps = workflow.jobs?.qualify?.steps;
	if (!Array.isArray(steps) || steps.length === 0) {
		fail("P15_INVOCATION_MISSING", "qualification job steps are missing");
	}
	return { workflow, steps };
}

function stepIndex(steps, expectedName) {
	return steps.findIndex((step) => step?.name === expectedName);
}

export function removeQualificationStep(qualificationYaml, nameIncludes) {
	const { workflow, steps } = qualifyJobSteps(qualificationYaml);
	const next = steps.filter((step) => !step.name?.includes(nameIncludes));
	if (next.length === steps.length) {
		fail(
			"P15_INVOCATION_MISSING",
			`qualification step ${nameIncludes} not found`,
		);
	}
	workflow.jobs.qualify.steps = next;
	return workflow;
}

export function verifyP15IndependentBuildStep(buildYaml) {
	const steps = buildJobSteps(buildYaml);
	const verifyName = "Verify P-15 native qualification wiring (independent)";
	const verifyIdx = stepIndex(steps, verifyName);
	if (verifyIdx < 0) {
		fail(
			"P15_INVOCATION_MISSING",
			"build must run independent P-15 wiring verification before product path",
		);
	}
	const command = steps[verifyIdx]?.run;
	if (command !== "node --import tsx scripts/ci-p15-verify.mjs") {
		fail(
			"P15_INVOCATION_MISSING",
			"build independent P-15 verifier command is missing or wrong",
		);
	}
	const blockedNames = [
		"Setup Node.js 24",
		"Install dependencies",
		"Run production build (single root output)",
		"Post-build product assertions",
	];
	const firstProductIdx = steps.findIndex((step) =>
		blockedNames.includes(step?.name),
	);
	if (firstProductIdx >= 0 && verifyIdx > firstProductIdx) {
		fail(
			"P15_INVOCATION_MISSING",
			"independent P-15 verifier must run before product/build work",
		);
	}
}

function qualificationSection(buildYaml) {
	const start = buildYaml.indexOf("\n  qualification:");
	if (start < 0) fail("P15_INVOCATION_MISSING", "qualification job is missing");
	const end = buildYaml.indexOf("\n  dispatch_biome:", start);
	return buildYaml.slice(start, end > start ? end : undefined);
}

function verifyDepCompatQualificationStep(qualificationYaml) {
	const { steps, workflow } = qualifyJobSteps(qualificationYaml);
	if (workflow.jobs?.qualify?.env?.TMPDIR != null) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification job must not set job-level TMPDIR (runner context unsupported here)",
		);
	}
	const depStep = steps.find((step) =>
		step.name?.includes("WP-L5-DEP-COMPAT strict consumers"),
	);
	if (!depStep) {
		fail("P15_CHECK_REMOVED", "DEP-COMPAT qualification step is missing");
	}
	const r9Step = steps.find((step) =>
		step.name?.includes("WP-L5-R9 consumer boundary"),
	);
	if (!r9Step) {
		fail("P15_CHECK_REMOVED", "R9 qualification step is missing");
	}
	const env = depStep.env ?? {};
	if (env.SUNTORY_DEP_COMPAT_E2E !== "1") {
		fail(
			"P15_GUARD_REMOVED",
			"SUNTORY_DEP_COMPAT_E2E guard is missing from dep-compat step",
		);
	}
	if (!String(env.TMPDIR ?? "").includes("runner.temp")) {
		fail(
			"P15_GUARD_REMOVED",
			"dep-compat step TMPDIR must point at runner.temp",
		);
	}
	if (!String(r9Step.env?.TMPDIR ?? "").includes("runner.temp")) {
		fail("P15_GUARD_REMOVED", "R9 step TMPDIR must point at runner.temp");
	}
	if (!String(depStep.run ?? "").includes("pnpm test:wp-l5-dep-compat")) {
		fail(
			"P15_CHECK_REMOVED",
			"pnpm test:wp-l5-dep-compat invocation is missing",
		);
	}
}

export function verifyP15WorkflowWiring({ buildYaml, qualificationYaml }) {
	verifyP15IndependentBuildStep(buildYaml);
	if (!buildYaml.includes("uses: ./.github/workflows/qualification.yml")) {
		fail("P15_INVOCATION_MISSING", "build.yml must call qualification.yml");
	}
	const buildWorkflow = parseWorkflow(buildYaml, "build.yml");
	const qualificationIf = String(buildWorkflow.jobs?.qualification?.if ?? "");
	if (!qualificationIf.includes("qualification_required")) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification applicability guard (qualification_required) is missing",
		);
	}
	if (!qualificationIf.includes("release_candidate")) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification release_candidate guard is missing",
		);
	}
	const section = qualificationSection(buildYaml);
	if (
		!/target_sha:\s*\$\{\{\s*needs\.scope\.outputs\.target_sha\s*\}\}/.test(
			section,
		)
	) {
		fail(
			"P15_INVOCATION_MISSING",
			"qualification target_sha binding to scope is missing",
		);
	}
	if (!/on:\s*[\s\S]*workflow_call:/.test(qualificationYaml)) {
		fail(
			"P15_INVOCATION_MISSING",
			"qualification.yml must be workflow_call only",
		);
	}
	verifyDepCompatQualificationStep(qualificationYaml);
	if (/run_package_tests\s+WP-L5-DEP-COMPAT/.test(buildYaml)) {
		fail(
			"P15_GUARD_BYPASSED",
			"frozen run_package_tests DEP-COMPAT wrapper must not remain in build.yml",
		);
	}
	return { ok: true, receipt: P15_NEGATIVE_CONTROL_RECEIPT };
}
