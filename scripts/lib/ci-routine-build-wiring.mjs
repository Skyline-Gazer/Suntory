import { parse } from "yaml";

const REQUIRED_TMPDIR_STEP_NAMES = [
	"WP-L5 qualification sources",
	"WP-L5-R9 consumer boundary",
	"WP-L5-DEP-COMPAT strict consumers",
	"Subpath production build probe",
];

function stepHasRunnerTemp(step) {
	return String(step?.env?.TMPDIR ?? "").includes("runner.temp");
}

export function verifyQualificationTmpdir(qualificationYaml) {
	const errors = [];
	const workflow = parse(qualificationYaml);
	const job = workflow?.jobs?.qualify;
	if (!job) {
		errors.push("qualification qualify job is missing");
		return { ok: false, errors };
	}
	if (job.env?.TMPDIR != null) {
		errors.push(
			"qualification job must not set job-level TMPDIR (runner context unsupported here)",
		);
	}
	for (const needle of REQUIRED_TMPDIR_STEP_NAMES) {
		const step = (job.steps ?? []).find((entry) =>
			entry?.name?.includes(needle),
		);
		if (!step) {
			errors.push(`qualification step missing: ${needle}`);
			continue;
		}
		if (!stepHasRunnerTemp(step)) {
			errors.push(`${needle} must set step-level TMPDIR from runner.temp`);
		}
	}
	return { ok: errors.length === 0, errors };
}

function section(buildYaml, stepName) {
	const marker = `- name: ${stepName}`;
	const start = buildYaml.indexOf(marker);
	if (start < 0) {
		return "";
	}
	const rest = buildYaml.slice(start + marker.length);
	const next = rest.search(/\n {6}- name: /);
	return next < 0 ? marker + rest : marker + rest.slice(0, next);
}

export function verifyRoutineSingleBuildWiring(buildYaml) {
	const errors = [];
	const production = section(
		buildYaml,
		"Run production build (single root output)",
	);
	const routineBudget = section(
		buildYaml,
		"Performance budget telemetry (single build artifact)",
	);
	const qualifyingBudget = section(
		buildYaml,
		"Performance budget and determinism probe (qualifying paths)",
	);

	if (!/scale300BuildWallMs/.test(production)) {
		errors.push("production build must record scale300BuildWallMs");
	}
	if (!/scope_class == 'routine_product'/.test(routineBudget)) {
		errors.push("routine budget step must be routine_product scoped");
	}
	if (/pnpm build/.test(routineBudget)) {
		errors.push("routine budget step must not rerun pnpm build");
	}
	if (!/scope_class == 'qualifying'/.test(qualifyingBudget)) {
		errors.push("qualifying budget probe must be qualifying scoped");
	}
	if (!/pnpm build/.test(qualifyingBudget)) {
		errors.push("qualifying budget probe must retain determinism rebuild");
	}

	return { ok: errors.length === 0, errors };
}
