/**
 * Static P-15 wiring verifier for DEP-COMPAT v3.1 native qualification dependency.
 * Plain Node only (no tsx / yaml at runtime) so documentation Build paths can verify without install.
 */

export const P15_VERIFY_COMMAND = "node scripts/ci-p15-verify.mjs";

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

function jobStepsFromYaml(workflowYaml, jobKey) {
	const jobStart = workflowYaml.search(new RegExp(`^  ${jobKey}:\\n`, "m"));
	if (jobStart < 0) {
		fail("P15_INVOCATION_MISSING", `${jobKey} job is missing`);
	}
	const tail = workflowYaml.slice(jobStart);
	const stepsMarker = tail.search(/^ {4}steps:\n/m);
	if (stepsMarker < 0) {
		fail("P15_INVOCATION_MISSING", `${jobKey} job steps are missing`);
	}
	const afterSteps = tail.slice(stepsMarker + "    steps:\n".length);
	const nextJob = afterSteps.search(/^ {2}[a-z0-9_]+:\n/m);
	const stepsSection = nextJob < 0 ? afterSteps : afterSteps.slice(0, nextJob);
	const blocks = stepsSection.split(/^ {6}- /m).slice(1);
	const steps = blocks.map((block) => {
		const nameLine = block.match(/^name: (.+)$/m);
		let run = "";
		if (/^\s*run: \|/m.test(block)) {
			const multiline = block.match(/^\s*run: \|\n((?: {10}.+\n?)+)/m);
			run = multiline ? multiline[1].replace(/^ {10}/gm, "").trimEnd() : "";
		} else {
			const single = block.match(/^\s*run: (.+)$/m);
			run = single?.[1]?.trim() ?? "";
		}
		return { name: nameLine?.[1]?.trim() ?? "", run };
	});
	if (steps.length === 0) {
		fail("P15_INVOCATION_MISSING", `${jobKey} job steps are missing`);
	}
	return steps;
}

function buildJobSteps(buildYaml) {
	return jobStepsFromYaml(buildYaml, "build");
}

function qualificationStepBlock(qualificationYaml, nameIncludes) {
	const anchor = qualificationYaml.indexOf(nameIncludes);
	if (anchor < 0) {
		return null;
	}
	const stepStart = qualificationYaml.lastIndexOf("- name:", anchor);
	if (stepStart < 0) {
		return null;
	}
	const next = qualificationYaml.indexOf("\n      - name:", stepStart + 8);
	return qualificationYaml.slice(
		stepStart,
		next > stepStart ? next : qualificationYaml.length,
	);
}

function qualifyJobHeaderBlock(qualificationYaml) {
	const start = qualificationYaml.search(/^ {2}qualify:\n/m);
	if (start < 0) {
		fail("P15_INVOCATION_MISSING", "qualify job is missing");
	}
	const tail = qualificationYaml.slice(start);
	const stepsAt = tail.search(/^ {4}steps:\n/m);
	if (stepsAt < 0) {
		fail("P15_INVOCATION_MISSING", "qualify job steps are missing");
	}
	return tail.slice(0, stepsAt);
}

function stepIndex(steps, expectedName) {
	return steps.findIndex((step) => step?.name === expectedName);
}

export function removeQualificationStep(qualificationYaml, nameIncludes) {
	const block = qualificationStepBlock(qualificationYaml, nameIncludes);
	if (!block) {
		fail(
			"P15_INVOCATION_MISSING",
			`qualification step ${nameIncludes} not found`,
		);
	}
	return qualificationYaml.replace(block, "");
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
	if (command !== P15_VERIFY_COMMAND) {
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
	if (start < 0) {
		fail("P15_INVOCATION_MISSING", "qualification job is missing");
	}
	const end = buildYaml.indexOf("\n  dispatch_biome:", start);
	return buildYaml.slice(start, end > start ? end : undefined);
}

function qualificationJobIf(buildYaml) {
	const block = qualificationSection(buildYaml);
	const ifMatch = block.match(/^ {4}if: (.+)$/m);
	if (!ifMatch) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification applicability guard (if) is missing",
		);
	}
	return ifMatch[1];
}

function verifyDepCompatQualificationStep(qualificationYaml) {
	const header = qualifyJobHeaderBlock(qualificationYaml);
	if (/^ {4}env:\n/m.test(header) && /TMPDIR:/m.test(header)) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification job must not set job-level TMPDIR (runner context unsupported here)",
		);
	}
	const depBlock = qualificationStepBlock(
		qualificationYaml,
		"WP-L5-DEP-COMPAT strict consumers",
	);
	if (!depBlock) {
		fail("P15_CHECK_REMOVED", "DEP-COMPAT qualification step is missing");
	}
	const r9Block = qualificationStepBlock(
		qualificationYaml,
		"WP-L5-R9 consumer boundary",
	);
	if (!r9Block) {
		fail("P15_CHECK_REMOVED", "R9 qualification step is missing");
	}
	if (!/SUNTORY_DEP_COMPAT_E2E:\s*"?1"?/m.test(depBlock)) {
		fail(
			"P15_GUARD_REMOVED",
			"SUNTORY_DEP_COMPAT_E2E guard is missing from dep-compat step",
		);
	}
	if (!/TMPDIR:\s*\$\{\{\s*runner\.temp\s*\}\}/m.test(depBlock)) {
		fail(
			"P15_GUARD_REMOVED",
			"dep-compat step TMPDIR must point at runner.temp",
		);
	}
	if (!/TMPDIR:\s*\$\{\{\s*runner\.temp\s*\}\}/m.test(r9Block)) {
		fail("P15_GUARD_REMOVED", "R9 step TMPDIR must point at runner.temp");
	}
	if (!/pnpm test:wp-l5-dep-compat/m.test(depBlock)) {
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
	const ifText = qualificationJobIf(buildYaml);
	if (!ifText.includes("qualification_required")) {
		fail(
			"P15_GUARD_REMOVED",
			"qualification applicability guard (qualification_required) is missing",
		);
	}
	if (!ifText.includes("release_candidate")) {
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
