/**
 * GitHub Actions step outputs for CI scope classification (#154).
 */

export const SCOPE_OUTPUT_KEYS = [
	"scope_class",
	"qualification_required",
	"build_install_required",
	"target_sha",
	"target_tree",
	"site_builds",
	"browser_runs",
	"frozen_batches",
];

const BOOL_KEYS = new Set(["qualification_required", "build_install_required"]);

const SHA_KEYS = new Set(["target_sha", "target_tree"]);
const COUNT_KEYS = new Set(["site_builds", "browser_runs", "frozen_batches"]);

const SHA40 = /^[0-9a-f]{40}$/;

function assertGitHubOutputLine(key, value) {
	if (value == null || value === "") {
		throw new Error(`missing GITHUB_OUTPUT value for ${key}`);
	}
	const s = String(value);
	if (s.includes("\n") || s.includes("\r")) {
		throw new Error(`invalid multiline GITHUB_OUTPUT for ${key}`);
	}
	if (BOOL_KEYS.has(key) && s !== "true" && s !== "false") {
		throw new Error(`GITHUB_OUTPUT ${key} must be true or false, got ${s}`);
	}
	if (SHA_KEYS.has(key) && !SHA40.test(s)) {
		throw new Error(`GITHUB_OUTPUT ${key} must be a 40-char sha, got ${s}`);
	}
	if (COUNT_KEYS.has(key) && !/^\d+$/.test(s)) {
		throw new Error(
			`GITHUB_OUTPUT ${key} must be a non-negative integer, got ${s}`,
		);
	}
	if (key === "scope_class" && !s) {
		throw new Error("GITHUB_OUTPUT scope_class must be non-empty");
	}
}

export function scopeToGitHubOutputLines(scope) {
	const values = {
		scope_class: scope.scopeClass,
		qualification_required: scope.qualification_required,
		build_install_required: scope.build_install_required,
		target_sha: scope.target?.sha,
		target_tree: scope.target?.tree,
		site_builds: scope.workCounts?.site_builds,
		browser_runs: scope.workCounts?.browser_runs,
		frozen_batches: scope.workCounts?.frozen_batches,
	};
	const lines = [];
	for (const key of SCOPE_OUTPUT_KEYS) {
		const raw = values[key];
		const lineValue =
			typeof raw === "boolean" ? (raw ? "true" : "false") : String(raw);
		assertGitHubOutputLine(key, lineValue);
		lines.push(`${key}=${lineValue}`);
	}
	return lines;
}

export function formatGitHubOutputBlock(lines) {
	return `${lines.join("\n")}\n`;
}
