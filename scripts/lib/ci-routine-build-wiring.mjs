export function verifyQualificationTmpdir(qualificationYaml) {
	const errors = [];
	if (
		!/env:\s*\n\s*TMPDIR:\s*\$\{\{\s*runner\.temp\s*\}\}/m.test(
			qualificationYaml,
		)
	) {
		errors.push("qualification job must export TMPDIR from runner.temp");
	}
	const r9Block = qualificationYaml.match(
		/- name: WP-L5-R9 consumer boundary[\s\S]*?(?=\n {6}- name:|\n {4}[a-z]|$)/,
	);
	if (!r9Block || !/TMPDIR:\s*\$\{\{\s*runner\.temp\s*\}\}/.test(r9Block[0])) {
		errors.push("R9 consumer step must set TMPDIR from runner.temp");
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
