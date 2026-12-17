#!/usr/bin/env node
// P-15: independently verify DEP-COMPAT CI wiring and bind fresh execution proof.

import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
	appendFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { parse as parseYaml } from "yaml";

export const P15_SCHEMA = "suntory.dep-compat.p15-proof.v1";
export const P15_PREFLIGHT_SCHEMA = "suntory.dep-compat.p15-preflight.v1";
export const P15_CONTEXT_SCHEMA = "suntory.dep-compat.p15-context.v1";
export const P15_CONSUMER_SCHEMA = "suntory.dep-compat.p15-consumer.v1";
export const DEFAULT_L5_BASELINE = "4b9519372c18311b7a09ed38feff980aeff5d714";
export const TEST_FILE = "scripts/wp-l5-dep-compat.test.mjs";
export const PROOF_SCRIPT = "scripts/dep-compat-ci-proof.mjs";
export const REPORTER_SCRIPT = "scripts/dep-compat-ci-reporter.mjs";
export const DEP_COMPAT_INPUTS = Object.freeze([
	"package.json",
	"pnpm-lock.yaml",
	"scripts/check-dep-peer-compat.mjs",
	"scripts/lib/dep-compat-consumer.mjs",
	"scripts/fixtures/wp-l5-dep-compat/",
]);
export const GUARD_SHA256 =
	"c9519e14a397b5011b5944b53befa2fdb9bf5887e6076276e42504718096f4b7";
export const EXECUTION_BLOCK_SHA256 =
	"908c580d84eb1b08b6504627d9c0d27b9b59ffcf06ee1d54ce655763a86f5a0b";
export const PREREQUISITE_GUARD_SHA256 =
	"5fb89a97454c49aef61bf6f460ad117d3d14a1ed12cc755eb0c8d4e9395857bd";
export const FROZEN_STEP_SHA256 =
	"2467547a732a358f9364a01a80bd56fc858fa5038579a31e522643f089f9036d";
export const EXPECTED_SUMMARY = Object.freeze({
	tests: 24,
	passed: 24,
	failed: 0,
	cancelled: 0,
	skipped: 0,
	todo: 0,
	topLevel: 24,
	suites: 0,
});
export const MANDATORY_ASSERTIONS = Object.freeze([
	{
		id: "M01",
		name: "RED: baseline caret @astrojs/mdx admits an incompatible peer set",
	},
	{
		id: "M02",
		name: "GREEN: candidate manifest satisfies Family A pins and peer proof",
	},
	{
		id: "M03",
		name: "P-13: packed manifest audit rejects unsatisfied mdx@8.2.0 (NC-1)",
	},
	{
		id: "M04",
		name: "P-14 fail-closed: manifest overrides are rejected (NC-2)",
	},
	{
		id: "M05",
		name: "P-14 fail-closed: weakened consumer enforcement is rejected (NC-3)",
	},
	{
		id: "M06",
		name: "P-14 fail-closed: missing manifest evidence is rejected",
	},
	{
		id: "M07",
		name: "P-14 fail-closed: unsupported range invariant is rejected",
	},
	{
		id: "M08",
		name: "P-13/P-14: repository audit reaches the unsatisfied peer before Family A pin rejection",
	},
	{
		id: "M09",
		name: "P-14/NC-3: repository audit reads persisted npm and pnpm enforcement settings",
	},
	{
		id: "M10",
		name: "P-13/P-14: lock-resolved Family A versions cannot be overridden by exact declarations",
	},
	{
		id: "M11",
		name: "P-14: lock evidence requires every relevant declared dependency",
	},
	{
		id: "M12",
		name: "P-14/NC-3: .npmrc parsing ignores comments and uses effective assignments",
	},
	{
		id: "M13",
		name: "P-14/NC-3: .npmrc parsing normalizes quoted effective settings",
	},
	{
		id: "M14",
		name: "P-14/NC-3: pnpm-workspace YAML parsing ignores comments and benign overrides",
	},
	{
		id: "M15",
		name: "P-14/NC-3: pnpm-workspace YAML parsing rejects quoted peer rules",
	},
	{
		id: "M16",
		name: "P-14/NC-3: pnpm-workspace YAML parsing rejects participating overrides",
	},
	{
		id: "M17",
		name: "P-14 fail-closed: malformed pnpm-workspace.yaml is rejected",
	},
	{
		id: "M18",
		name: "P-14: repository audit uses resolved importer versions",
	},
	{
		id: "M19",
		name: "P-14 fail-closed: malformed pnpm-lock.yaml is rejected",
	},
	{
		id: "M20",
		name: "P-14 fail-closed: pnpm-lock.yaml without importer compatibility evidence is rejected",
	},
	{ id: "M21", name: "P-16: positive environment restores after NC controls" },
	{ id: "M22", name: "MDX assertion helper detects missing rendered regions" },
]);
export const STRICT_CONSUMER_ASSERTIONS = Object.freeze(
	["npm", "pnpm"].map((manager) => ({
		id: `SC-${manager.toUpperCase()}`,
		name: `P-04/P-05/P-10/P-11/P-12: strict ${manager} consumer install, builds, MDX render`,
	})),
);

const ALL_ASSERTIONS = [...MANDATORY_ASSERTIONS, ...STRICT_CONSUMER_ASSERTIONS];
const ASSERTION_BY_NAME = new Map(
	ALL_ASSERTIONS.map((entry) => [entry.name, entry]),
);
const MANDATORY_IDS = MANDATORY_ASSERTIONS.map((entry) => entry.id);
const STRICT_IDS = STRICT_CONSUMER_ASSERTIONS.map((entry) => entry.id);
export const BOUND_FILES = Object.freeze([
	".github/workflows/asset-provenance.yml",
	".github/workflows/biome.yml",
	".github/workflows/build.yml",
	".github/workflows/qualification.yml",
	"package.json",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	TEST_FILE,
	PROOF_SCRIPT,
	REPORTER_SCRIPT,
	"scripts/dep-compat-ci-proof.test.mjs",
	"scripts/check-dep-peer-compat.mjs",
	"scripts/ci-scope.inventory.json",
	"scripts/ci-scope.mjs",
	"scripts/lib/dep-compat-consumer.mjs",
	"scripts/lib/consumer-contract.mjs",
	"scripts/verify-playwright-report.mjs",
	"scripts/fixtures/wp-l5-dep-compat/index.mdx",
	"scripts/fixtures/wp-l5-dep-compat/ProbePanel.astro",
	"starter/README.md",
	"starter/astro.config.mjs",
	"starter/package.json",
	"starter/src/content.config.ts",
	"starter/suntory.config.yaml",
]);
const ENV_KEYS = Object.freeze([
	"CI",
	"GITHUB_ACTIONS",
	"GITHUB_EVENT_NAME",
	"GITHUB_REPOSITORY",
	"GITHUB_REPOSITORY_ID",
	"GITHUB_WORKFLOW",
	"GITHUB_WORKFLOW_REF",
	"GITHUB_WORKFLOW_SHA",
	"GITHUB_RUN_ID",
	"GITHUB_RUN_ATTEMPT",
	"GITHUB_RUN_NUMBER",
	"GITHUB_JOB",
	"GITHUB_SHA",
	"GITHUB_REF",
	"GITHUB_BASE_REF",
	"GITHUB_HEAD_REF",
	"RUNNER_OS",
	"RUNNER_ARCH",
	"ImageOS",
	"ImageVersion",
	"NODE_VERSION",
	"PNPM_VERSION",
]);

export class P15Error extends Error {
	constructor(code, message) {
		super(`${code}: ${message}`);
		this.name = "P15Error";
		this.code = code;
	}
}

function fail(code, message) {
	throw new P15Error(code, message);
}

export function sha256(value) {
	return createHash("sha256").update(value).digest("hex");
}

export function canonicalJson(value) {
	if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
	if (value && typeof value === "object") {
		return `{${Object.keys(value)
			.sort()
			.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
			.join(",")}}`;
	}
	return JSON.stringify(value);
}

function sameJson(left, right) {
	return canonicalJson(left) === canonicalJson(right);
}

function assertSame(actual, expected, code, message) {
	if (!sameJson(actual, expected)) fail(code, message);
}

function isHex(value, length) {
	return new RegExp(`^[0-9a-f]{${length}}$`).test(String(value ?? ""));
}

function run(commandName, args, options = {}) {
	const encoding = Object.hasOwn(options, "encoding")
		? options.encoding
		: "utf8";
	const result = spawnSync(commandName, args, {
		cwd: options.cwd,
		encoding,
		env: options.env ?? process.env,
		maxBuffer: options.maxBuffer ?? 128 * 1024 * 1024,
	});
	if (result.error) {
		fail(
			options.code ?? "P15_COMMAND_FAILED",
			`${commandName} ${args.join(" ")} could not spawn: ${result.error.message}`,
		);
	}
	return result;
}

function mustSucceed(commandName, args, options = {}) {
	const result = run(commandName, args, options);
	if (result.status !== 0) {
		const detail = result.stderr ? `: ${String(result.stderr).trim()}` : "";
		fail(
			options.code ?? "P15_COMMAND_FAILED",
			`${commandName} ${args.join(" ")} exited ${result.status ?? "signal"}${detail}`,
		);
	}
	return result.stdout;
}

function git(repoRoot, args, encoding = "utf8") {
	return mustSucceed("git", args, {
		cwd: repoRoot,
		encoding,
		code: "P15_GIT_FAILED",
	});
}

function gitExists(repoRoot, object) {
	return run("git", ["cat-file", "-e", object], { cwd: repoRoot }).status === 0;
}

function archiveSha(repoRoot, revision) {
	return sha256(git(repoRoot, ["archive", "--format=tar", revision], null));
}

function parseEvent(env) {
	if (!env.GITHUB_EVENT_PATH) return {};
	try {
		return JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
	} catch (error) {
		fail("P15_EVENT_UNPARSEABLE", error.message);
	}
}

export function captureRevision(
	repoRoot,
	env = process.env,
	event = parseEvent(env),
) {
	const checkedOutCommit = git(repoRoot, ["rev-parse", "HEAD"]).trim();
	const checkedOutTree = git(repoRoot, ["rev-parse", "HEAD^{tree}"]).trim();
	const parents = git(repoRoot, ["show", "-s", "--format=%P", "HEAD"])
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	const checkedOutArchive = archiveSha(repoRoot, "HEAD");
	const eventName = env.GITHUB_EVENT_NAME ?? "local";
	if (eventName === "workflow_dispatch") {
		if (!isHex(env.GITHUB_SHA, 40) || !isHex(env.P15_TARGET_SHA, 40)) {
			fail(
				"P15_DISPATCH_IDENTITY_MISSING",
				"dispatch ref or immutable target SHA is unavailable",
			);
		}
		if (checkedOutCommit !== env.P15_TARGET_SHA) {
			fail(
				"P15_CHECKOUT_MISMATCH",
				`HEAD ${checkedOutCommit} does not match dispatch target ${env.P15_TARGET_SHA}`,
			);
		}
		const isMerge = parents.length > 1;
		return {
			checkout_kind: "release_candidate",
			merge_relation: isMerge ? "merge_commit" : "single_commit",
			candidate_scope: "release_candidate",
			candidate_credit: true,
			checked_out_commit: checkedOutCommit,
			checked_out_tree: checkedOutTree,
			checked_out_parents: parents,
			checked_out_archive_sha256: checkedOutArchive,
			head_commit: checkedOutCommit,
			head_tree: checkedOutTree,
			head_archive_sha256: checkedOutArchive,
			base_commit: null,
			base_ref: null,
			base_is_ancestor_of_head: null,
			merge_commit: isMerge ? checkedOutCommit : null,
			head_tree_equals_checked_out_tree: true,
			execution_commit: checkedOutCommit,
			execution_tree: checkedOutTree,
			execution_archive_sha256: checkedOutArchive,
			run_at_pr_head: false,
			dispatch_ref_commit: env.GITHUB_SHA,
		};
	}
	if (env.GITHUB_SHA && env.GITHUB_SHA !== checkedOutCommit) {
		fail(
			"P15_CHECKOUT_MISMATCH",
			`HEAD ${checkedOutCommit} does not match GITHUB_SHA ${env.GITHUB_SHA}`,
		);
	}
	if (eventName === "pull_request") {
		const head = event.pull_request?.head?.sha;
		const base = event.pull_request?.base?.sha;
		const baseRef =
			event.pull_request?.base?.ref ?? env.GITHUB_BASE_REF ?? null;
		if (!isHex(head, 40) || !isHex(base, 40)) {
			fail(
				"P15_PR_IDENTITY_MISSING",
				"PR head/base identities are unavailable",
			);
		}
		if (
			!gitExists(repoRoot, `${head}^{commit}`) ||
			!gitExists(repoRoot, `${base}^{commit}`)
		) {
			fail("P15_PR_COMMIT_MISSING", "PR head/base commits are not fetched");
		}
		if (parents.length !== 2 || parents[0] !== base || parents[1] !== head) {
			fail(
				"P15_PR_MERGE_PARENTS_MISMATCH",
				"checkout is not the expected PR merge commit",
			);
		}
		const headTree = git(repoRoot, ["rev-parse", `${head}^{tree}`]).trim();
		const headArchive = archiveSha(repoRoot, head);
		const ancestry = run("git", ["merge-base", "--is-ancestor", base, head], {
			cwd: repoRoot,
		});
		if (ancestry.status !== 0 && ancestry.status !== 1) {
			fail("P15_ANCESTRY_CHECK_FAILED", "could not compare PR base and head");
		}
		const shadow = headTree === checkedOutTree;
		const executionCommit = shadow ? head : checkedOutCommit;
		const executionTree = shadow ? headTree : checkedOutTree;
		return {
			checkout_kind: "pull_request_merge",
			merge_relation: shadow ? "head_tree_shadow" : "integrated_merge",
			candidate_scope: shadow ? "pr_head" : "merge_integration",
			candidate_credit: shadow,
			checked_out_commit: checkedOutCommit,
			checked_out_tree: checkedOutTree,
			checked_out_parents: parents,
			checked_out_archive_sha256: checkedOutArchive,
			head_commit: head,
			head_tree: headTree,
			head_archive_sha256: headArchive,
			base_commit: base,
			base_ref: baseRef,
			base_is_ancestor_of_head: ancestry.status === 0,
			merge_commit: checkedOutCommit,
			head_tree_equals_checked_out_tree: shadow,
			execution_commit: executionCommit,
			execution_tree: executionTree,
			execution_archive_sha256: shadow ? headArchive : checkedOutArchive,
			run_at_pr_head: shadow,
		};
	}
	const isMerge = parents.length > 1;
	const devIntegration =
		eventName === "push" && env.GITHUB_REF === "refs/heads/dev";
	const local = eventName === "local";
	return {
		checkout_kind: isMerge ? "merge_commit" : "commit",
		merge_relation: isMerge ? "non_pr_merge" : "single_commit",
		candidate_scope: local
			? "local"
			: devIntegration
				? "integrated_dev"
				: "pushed_revision",
		candidate_credit: !local && !devIntegration,
		checked_out_commit: checkedOutCommit,
		checked_out_tree: checkedOutTree,
		checked_out_parents: parents,
		checked_out_archive_sha256: checkedOutArchive,
		head_commit: checkedOutCommit,
		head_tree: checkedOutTree,
		head_archive_sha256: checkedOutArchive,
		base_commit: null,
		base_ref: env.GITHUB_BASE_REF || null,
		base_is_ancestor_of_head: null,
		merge_commit: isMerge ? checkedOutCommit : null,
		head_tree_equals_checked_out_tree: true,
		execution_commit: checkedOutCommit,
		execution_tree: checkedOutTree,
		execution_archive_sha256: checkedOutArchive,
		run_at_pr_head: false,
	};
}

function captureIdentifiers(repoRoot, env, event) {
	return {
		repository: env.GITHUB_REPOSITORY ?? "local",
		event_name: env.GITHUB_EVENT_NAME ?? "local",
		workflow: env.GITHUB_WORKFLOW ?? "Build and Check",
		workflow_ref: env.GITHUB_WORKFLOW_REF ?? null,
		workflow_sha: env.GITHUB_WORKFLOW_SHA ?? null,
		workflow_file_sha256: sha256(
			readFileSync(join(repoRoot, ".github/workflows/build.yml")),
		),
		run_id: env.GITHUB_RUN_ID ?? "local",
		run_number: env.GITHUB_RUN_NUMBER ?? null,
		run_attempt: env.GITHUB_RUN_ATTEMPT ?? "1",
		job: env.GITHUB_JOB ?? "build",
		ref: env.GITHUB_REF ?? null,
		base_ref: env.GITHUB_BASE_REF ?? null,
		head_ref: env.GITHUB_HEAD_REF ?? null,
		pr_number:
			env.GITHUB_EVENT_NAME === "pull_request"
				? (event.number ?? event.pull_request?.number ?? null)
				: null,
	};
}

function findStep(steps, name, code) {
	const matches = steps.filter((step) => step.name === name);
	if (matches.length !== 1) fail(code, `expected one workflow step: ${name}`);
	return { step: matches[0], index: steps.indexOf(matches[0]) };
}

function stepEnabled(step, code) {
	if (step?.if !== undefined || step?.["continue-on-error"] !== undefined) {
		fail(code, `${step?.name} has a conditional or suppression bypass`);
	}
}

function verifyFrozenScript(step) {
	const normalized = String(step?.run ?? "").replaceAll("\r\n", "\n");
	const invocations = normalized
		.split("\n")
		.filter((line) =>
			line.trimStart().startsWith("run_package_tests WP-L5-DEP-COMPAT"),
		);
	if (invocations.length === 0)
		fail("P15_INVOCATION_MISSING", "WP-L5-DEP-COMPAT invocation is missing");
	if (invocations.length > 1)
		fail(
			"P15_INVOCATION_DUPLICATE",
			"WP-L5-DEP-COMPAT invocation is duplicated",
		);
	const firstInvocation = normalized.indexOf(
		"run_package_tests WP-L5-DEP-COMPAT",
	);
	const headSwitch = normalized.indexOf(
		'git switch --detach "$DEP_COMPAT_P15_EXECUTION_COMMIT"',
	);
	if (firstInvocation < 0 || headSwitch < 0 || headSwitch > firstInvocation) {
		fail(
			"P15_INVOCATION_BYPASSED",
			"PR-head execution switch must precede the DEP-COMPAT invocation",
		);
	}
	const guardStart = normalized.indexOf("run_package_tests() {\n");
	if (
		guardStart < 0 ||
		(guardStart > 0 && normalized[guardStart - 1] !== "\n")
	) {
		fail("P15_GUARD_MISSING", "run_package_tests guard is missing");
	}
	const guardEnd = normalized.indexOf("\n}\n", guardStart);
	if (guardEnd < 0)
		fail("P15_GUARD_MISSING", "run_package_tests guard is incomplete");
	const guard = normalized.slice(guardStart, guardEnd + 3);
	if (!guard.includes('if [[ ! -f "$test_file" ]]; then')) {
		fail("P15_GUARD_MISSING", "applicability guard is missing");
	}
	if (sha256(guard) !== GUARD_SHA256) {
		fail("P15_GUARD_BYPASSED", "reviewed run_package_tests guard changed");
	}
	const finalizeLine = `node ${PROOF_SCRIPT} finalize`;
	const finalizers = normalized
		.split("\n")
		.filter((line) => line.trim() === finalizeLine);
	if (finalizers.length === 0)
		fail("P15_VERIFIER_MISSING", "P-15 proof finalizer is missing");
	if (finalizers.length > 1)
		fail("P15_VERIFIER_DUPLICATE", "P-15 proof finalizer is duplicated");
	const execStart = normalized.indexOf("restore_p15_checkout() {\n");
	const execMarker = `\n${finalizeLine}`;
	const execEnd =
		execStart >= 0 ? normalized.indexOf(execMarker, execStart) : -1;
	if (
		execStart < 0 ||
		(execStart > 0 && normalized[execStart - 1] !== "\n") ||
		execEnd < 0
	) {
		fail(
			execStart < 0 ? "P15_SCOPE_GUARD_MISSING" : "P15_EXECUTION_BLOCK_INVALID",
			"reviewed scope guard or execution block is incomplete",
		);
	}
	const execBlock = normalized.slice(execStart, execEnd + execMarker.length);
	if (!execBlock.includes("git status --porcelain --untracked-files=no")) {
		fail(
			"P15_CLEAN_TREE_CHECK_MISSING",
			"clean tracked-tree check before invocation is missing",
		);
	}
	if (sha256(execBlock) !== EXECUTION_BLOCK_SHA256) {
		fail("P15_INVOCATION_BYPASSED", "reviewed execution block changed");
	}
	const normalizedStep = structuredClone(step);
	normalizedStep.run = normalized;
	if (sha256(canonicalJson(normalizedStep)) !== FROZEN_STEP_SHA256) {
		fail(
			"P15_FROZEN_STEP_BYPASSED",
			"reviewed frozen package step changed outside the pinned blocks",
		);
	}
}

export function verifyWorkflowWiring(
	workflowText,
	{ baseline = DEFAULT_L5_BASELINE } = {},
) {
	let workflow;
	try {
		workflow = parseYaml(workflowText);
	} catch (error) {
		fail(
			"P15_WORKFLOW_PARSE",
			`workflow YAML is unparseable: ${error.message}`,
		);
	}
	const job = workflow?.jobs?.build;
	if (!job || !Array.isArray(job.steps))
		fail("P15_WORKFLOW_PARSE", "Build job steps are missing");
	if (
		String(job.if ?? "") !== "always()" ||
		job["continue-on-error"] !== undefined ||
		job.uses !== undefined
	) {
		fail(
			"P15_BUILD_JOB_BYPASSED",
			"Build job has a conditional, suppression or reusable bypass",
		);
	}
	const steps = job.steps;
	const checkouts = steps.filter((step) =>
		/^actions\/checkout@/.test(String(step.uses ?? "")),
	);
	if (checkouts.length !== 1)
		fail("P15_CHECKOUT_MISSING", "expected one checkout checkout");
	const checkout = checkouts[0];
	if (!/^actions\/checkout@[0-9a-f]{40}$/.test(String(checkout.uses ?? ""))) {
		fail("P15_CHECKOUT_UNPINNED", "checkout is not pinned");
	}
	if (String(checkout.with?.["fetch-depth"] ?? "") !== "0") {
		fail(
			"P15_CHECKOUT_HISTORY_MISSING",
			"checkout does not fetch full history",
		);
	}
	if (
		String(checkout.with?.ref ?? "") !== "${{ needs.scope.outputs.target_sha }}"
	) {
		fail(
			"P15_TARGET_BINDING_MISSING",
			"checkout is not bound to the trusted scope target",
		);
	}
	stepEnabled(checkout, "P15_CHECKOUT_BYPASSED");
	if (
		!Array.isArray(job.needs) ||
		!["scope", "audit", "qualification", "quality_release"].every((name) =>
			job.needs.includes(name),
		)
	) {
		fail(
			"P15_REQUIRED_CHECK_MISSING",
			"Build does not depend on scope, audit, qualification and release quality",
		);
	}
	const prerequisite = findStep(
		steps,
		"Verify mandatory prerequisites",
		"P15_REQUIRED_CHECK_MISSING",
	);
	stepEnabled(prerequisite.step, "P15_REQUIRED_CHECK_BYPASSED");
	const prerequisiteScript = String(prerequisite.step.run ?? "")
		.replaceAll("\r\n", "\n")
		.trim();
	if (sha256(prerequisiteScript) !== PREREQUISITE_GUARD_SHA256) {
		fail(
			"P15_REQUIRED_CHECK_BYPASSED",
			"mandatory prerequisite guard differs from the reviewed result checks",
		);
	}
	const preflight = findStep(
		steps,
		"Verify DEP-COMPAT CI wiring and P-15 context",
		"P15_PREFLIGHT_MISSING",
	);
	const capture = findStep(
		steps,
		"Capture DEP-COMPAT P-15 execution context",
		"P15_CAPTURE_MISSING",
	);
	stepEnabled(preflight.step, "P15_PREFLIGHT_BYPASSED");
	stepEnabled(capture.step, "P15_CAPTURE_BYPASSED");
	if (
		String(preflight.step.run ?? "").trim() !== `node ${PROOF_SCRIPT} preflight`
	) {
		fail(
			"P15_PREFLIGHT_MISSING",
			"preflight step does not invoke the verifier",
		);
	}
	if (
		String(capture.step.run ?? "").trim() !== `node ${PROOF_SCRIPT} capture`
	) {
		fail("P15_CAPTURE_MISSING", "capture step does not invoke the verifier");
	}
	if (capture.step.id !== "p15_context") {
		fail(
			"P15_CONTEXT_BINDING_MISSING",
			"capture step lacks reviewed output id",
		);
	}
	const installIndex = steps.findIndex(
		(step) => step.name === "Install dependencies",
	);
	const buildIndex = steps.findIndex(
		(step) => step.name === "Run Production Build",
	);
	if (installIndex < 0 || buildIndex < 0)
		fail("P15_WORKFLOW_WIRING", "install/build anchors are missing");
	if (
		preflight.index <= installIndex ||
		preflight.index >= buildIndex ||
		preflight.index >= capture.index
	) {
		fail(
			"P15_PREFLIGHT_MISPLACED",
			"preflight must follow install and precede capture/build",
		);
	}
	if (capture.index <= installIndex || capture.index >= buildIndex) {
		fail(
			"P15_CAPTURE_MISPLACED",
			"capture must follow install and precede build",
		);
	}
	const frozen = findStep(
		steps,
		"Run frozen package checks when applicable",
		"P15_FROZEN_STEP_MISSING",
	);
	stepEnabled(frozen.step, "P15_FROZEN_STEP_BYPASSED");
	for (const [label, step] of [
		["preflight", preflight.step],
		["capture", capture.step],
		["frozen", frozen.step],
	]) {
		if (
			String(step.env?.P15_SCOPE ?? "") !== "${{ needs.scope.outputs.scope }}"
		) {
			fail(
				"P15_SCOPE_BINDING_MISSING",
				`${label} is not bound to the trusted scope output`,
			);
		}
		if (
			String(step.env?.P15_TARGET_SHA ?? "") !==
			"${{ needs.scope.outputs.target_sha }}"
		) {
			fail(
				"P15_TARGET_BINDING_MISSING",
				`${label} is not bound to the trusted target output`,
			);
		}
	}
	if (
		String(preflight.step.env?.L5_BASELINE ?? "") !== baseline ||
		String(frozen.step.env?.L5_BASELINE ?? "") !== baseline
	) {
		fail("P15_BASELINE_MISMATCH", "L5_BASELINE differs from verifier");
	}
	if (
		String(frozen.step.env?.DEP_COMPAT_P15_CONTEXT_SHA256 ?? "").trim() !==
		"${{ steps.p15_context.outputs.context_sha256 }}"
	) {
		fail(
			"P15_CONTEXT_BINDING_MISSING",
			"context digest is not bound through capture step output",
		);
	}
	verifyFrozenScript(frozen.step);
	return {
		steps,
		checkout,
		preflight: preflight.step,
		capture: capture.step,
		frozen: frozen.step,
		invocation: {
			packageName: "WP-L5-DEP-COMPAT",
			testFile: TEST_FILE,
			paths: [...DEP_COMPAT_INPUTS],
		},
	};
}

export function classifyApplicability(
	repoRoot,
	{
		baseline = DEFAULT_L5_BASELINE,
		testFile = TEST_FILE,
		productPaths = DEP_COMPAT_INPUTS,
		scope,
	} = {},
) {
	if (scope === "docs" || scope === "routine") {
		return {
			classification: "NOT_APPLICABLE",
			reason: `trusted ci-scope classified ${scope}`,
		};
	}
	if (scope === "qualifying") {
		return {
			classification: "EXECUTION_REQUIRED",
			reason: "trusted ci-scope classified qualifying",
		};
	}
	if (existsSync(join(repoRoot, testFile))) {
		return {
			classification: "EXECUTION_REQUIRED",
			reason: "qualification test file is present",
		};
	}
	if (!gitExists(repoRoot, `${baseline}^{commit}`)) {
		return {
			classification: "EXECUTION_REQUIRED",
			reason: "classification is ambiguous because L5_BASELINE is unavailable",
		};
	}
	if (gitExists(repoRoot, `${baseline}:${testFile}`)) {
		return {
			classification: "EXECUTION_REQUIRED",
			reason: "qualification test file was removed from L5_BASELINE",
		};
	}
	const diff = run(
		"git",
		["diff", "--quiet", baseline, "HEAD", "--", ...productPaths],
		{ cwd: repoRoot },
	);
	if (diff.status === 0) {
		return {
			classification: "NOT_APPLICABLE",
			reason:
				"qualification test and guarded product inputs are absent and unchanged from L5_BASELINE",
		};
	}
	return {
		classification: "EXECUTION_REQUIRED",
		reason:
			diff.status === 1
				? "guarded product inputs changed from L5_BASELINE"
				: "classification is ambiguous because the baseline diff failed",
	};
}

function captureArtifacts(repoRoot, revision, classification) {
	const files = {};
	for (const file of BOUND_FILES) {
		const absolute = join(repoRoot, file);
		if (!existsSync(absolute)) {
			if (classification === "NOT_APPLICABLE" && file === TEST_FILE) continue;
			fail("P15_ARTIFACT_MISSING", `bound input ${file} is missing`);
		}
		const working = readFileSync(absolute);
		const fromCommit = run(
			"git",
			["show", `${revision.checked_out_commit}:${file}`],
			{
				cwd: repoRoot,
				encoding: null,
				code: "P15_ARTIFACT_MISSING",
			},
		);
		if (fromCommit.status !== 0)
			fail("P15_ARTIFACT_MISSING", `${file} is absent from checkout`);
		const digest = sha256(working);
		if (digest !== sha256(fromCommit.stdout)) {
			fail("P15_ARTIFACT_DIRTY", `${file} does not match checked-out commit`);
		}
		files[file] = digest;
	}
	const manifest_sha256 = sha256(
		Object.entries(files)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([file, digest]) => `${file}\0${digest}\n`)
			.join(""),
	);
	return { manifest_sha256, files };
}

function captureEnvironment(repoRoot, env = process.env) {
	const node_version = process.version;
	if (!/^v24\./.test(node_version))
		fail("P15_NODE_VERSION", `Node 24 required; got ${node_version}`);
	const npm_version = String(
		mustSucceed("npm", ["--version"], {
			cwd: repoRoot,
			code: "P15_TOOL_VERSION",
		}),
	).trim();
	const pnpm_version = String(
		mustSucceed("pnpm", ["--version"], {
			cwd: repoRoot,
			code: "P15_TOOL_VERSION",
		}),
	).trim();
	const manifest = JSON.parse(
		readFileSync(join(repoRoot, "package.json"), "utf8"),
	);
	if (manifest.packageManager !== `pnpm@${pnpm_version}`) {
		fail(
			"P15_PNPM_VERSION",
			`pnpm ${pnpm_version} does not match ${manifest.packageManager}`,
		);
	}
	const values = {};
	for (const key of ENV_KEYS)
		if (typeof env[key] === "string") values[key] = env[key];
	return {
		node_version,
		npm_version,
		pnpm_version,
		values,
		sha256: sha256(canonicalJson(values)),
	};
}

function captureInputs(repoRoot) {
	const files = {
		package_json_sha256: "package.json",
		pnpm_lock_sha256: "pnpm-lock.yaml",
		pnpm_workspace_sha256: "pnpm-workspace.yaml",
		installed_lock_sha256: "node_modules/.pnpm/lock.yaml",
		modules_metadata_sha256: "node_modules/.modules.yaml",
	};
	const output = {};
	for (const [key, relativePath] of Object.entries(files)) {
		const absolute = join(repoRoot, relativePath);
		if (!existsSync(absolute))
			fail("P15_INSTALLED_INPUT_MISSING", `${relativePath} is missing`);
		output[key] = sha256(readFileSync(absolute));
	}
	return output;
}

function normalizeGraphValue(value, replacements) {
	if (typeof value === "string") {
		let output = value;
		for (const [from, to] of replacements) output = output.replaceAll(from, to);
		return output;
	}
	if (Array.isArray(value))
		return value.map((item) => normalizeGraphValue(item, replacements));
	if (value && typeof value === "object") {
		return Object.fromEntries(
			Object.keys(value)
				.sort()
				.map((key) => [key, normalizeGraphValue(value[key], replacements)]),
		);
	}
	return value;
}

function dependencyNodeCount(graph) {
	let count = 0;
	const walk = (node) => {
		if (Array.isArray(node)) {
			for (const item of node) walk(item);
			return;
		}
		if (!node || typeof node !== "object") return;
		for (const field of [
			"dependencies",
			"devDependencies",
			"optionalDependencies",
		]) {
			for (const child of Object.values(node[field] ?? {})) {
				count += 1;
				walk(child);
			}
		}
	};
	walk(graph);
	return count;
}

function captureGraph(repoRoot, outputFile) {
	const args = ["list", "--depth", "Infinity", "--json"];
	const result = run("pnpm", args, {
		cwd: repoRoot,
		code: "P15_GRAPH_CAPTURE",
	});
	if (result.status !== 0) {
		fail(
			"P15_GRAPH_CAPTURE",
			`pnpm list exited ${result.status}: ${String(result.stderr ?? "").trim()}`,
		);
	}
	let parsed;
	try {
		parsed = JSON.parse(result.stdout);
	} catch (error) {
		fail(
			"P15_GRAPH_CAPTURE",
			`pnpm list JSON is unparseable: ${error.message}`,
		);
	}
	const nodeModules = join(repoRoot, "node_modules");
	const dependencyRoot = existsSync(nodeModules)
		? dirname(realpathSync(nodeModules))
		: null;
	const roots = [
		...new Set(
			[repoRoot, realpathSync(repoRoot), dependencyRoot].filter(Boolean),
		),
	].sort((a, b) => b.length - a.length);
	const normalized = normalizeGraphValue(
		parsed,
		roots.map((root) => [root, "<WORKSPACE>"]),
	);
	const bytes = Buffer.from(JSON.stringify(normalized));
	if (outputFile) writeFileSync(outputFile, bytes);
	return {
		manager: "pnpm",
		command: "pnpm list --depth Infinity --json",
		exit_code: 0,
		raw_sha256: sha256(result.stdout),
		normalized_sha256: sha256(bytes),
		node_count: dependencyNodeCount(normalized),
	};
}

function proofDirectory(env) {
	return env.DEP_COMPAT_P15_DIR
		? resolve(env.DEP_COMPAT_P15_DIR)
		: join(env.RUNNER_TEMP || os.tmpdir(), "dep-compat-p15");
}

function writeJson(file, value) {
	writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function readJson(file, code) {
	try {
		return JSON.parse(readFileSync(file, "utf8"));
	} catch (error) {
		fail(code, `${file} is unreadable or unparseable: ${error.message}`);
	}
}

function appendEnv(file, values) {
	if (!file) return;
	for (const [key, value] of Object.entries(values)) {
		appendFileSync(file, `${key}=${String(value).replaceAll("\n", " ")}\n`);
	}
}

function freshProofDirectory(directory) {
	if (existsSync(directory)) {
		if (readdirSync(directory).length > 0)
			fail("P15_PROOF_DIR_NOT_FRESH", `${directory} is not empty`);
	} else {
		mkdirSync(directory, { recursive: true });
	}
}

function readRecord(directory, name, schema, code) {
	const file = join(directory, name);
	const bytes = readFileSync(file);
	const value = readJson(file, code);
	if (value?.schema !== schema) fail(code, `${name} schema mismatch`);
	return { file, bytes, sha256: sha256(bytes), value };
}

export function parseNodeTestEvents(
	text,
	{ contextSha256, nonce, expectedFile, expectedCommit, expectedTree } = {},
) {
	const lines = String(text)
		.split("\n")
		.filter((line) => line.trim() !== "");
	if (lines.length === 0)
		fail("P15_RESULTS_EMPTY", "node:test result stream is empty");
	let execution = null;
	let plan = null;
	let summary = null;
	let notGreen = false;
	const results = new Map();
	for (const line of lines) {
		let event;
		try {
			event = JSON.parse(line);
		} catch (error) {
			fail(
				"P15_RESULTS_MALFORMED",
				`result line is not JSON: ${error.message}`,
			);
		}
		if (
			(contextSha256 && event.context_sha256 !== contextSha256) ||
			(nonce && event.nonce !== nonce)
		) {
			fail(
				"P15_RESULTS_REPLAYED",
				"node:test result context or nonce does not match",
			);
		}
		const data = event.data ?? {};
		if (event.type === "p15:execution") {
			if (execution) fail("P15_RESULTS_DUPLICATE", "duplicate execution event");
			if (
				!isHex(data.commit, 40) ||
				!isHex(data.tree, 40) ||
				(expectedCommit && data.commit !== expectedCommit) ||
				(expectedTree && data.tree !== expectedTree)
			) {
				fail(
					"P15_EXECUTION_REVISION_MISMATCH",
					"execution revision does not match expected HEAD",
				);
			}
			execution = { commit: data.commit, tree: data.tree };
			continue;
		}
		if (event.type === "test:pass" || event.type === "test:fail") {
			if (!data.name || !data.file)
				fail("P15_RESULTS_MALFORMED", "result missing name or file");
			if (expectedFile && data.file !== expectedFile) {
				fail("P15_RESULTS_FILE_MISMATCH", `unexpected test file ${data.file}`);
			}
			if (results.has(data.name))
				fail("P15_RESULTS_DUPLICATE", `duplicate assertion ${data.name}`);
			if (event.type === "test:fail" || data.skip || data.todo) notGreen = true;
			results.set(data.name, event.type);
			continue;
		}
		if (event.type === "test:plan") {
			if (plan !== null) fail("P15_RESULTS_INCOMPLETE", "duplicate plan");
			plan = data.count;
			continue;
		}
		if (event.type === "test:summary") {
			if (summary !== null) fail("P15_RESULTS_INCOMPLETE", "duplicate summary");
			summary = data;
		}
	}
	if (!execution)
		fail(
			"P15_RESULTS_EXECUTION_IDENTITY",
			"execution identity event is missing",
		);
	if (plan === null || summary === null)
		fail("P15_RESULTS_INCOMPLETE", "plan or summary is missing");
	if (plan !== ALL_ASSERTIONS.length)
		fail("P15_RESULTS_COUNTS", `plan count must be ${ALL_ASSERTIONS.length}`);
	const counts = summary.counts ?? {};
	if (
		summary.success !== true ||
		Object.entries(EXPECTED_SUMMARY).some(
			([key, value]) => counts[key] !== value,
		)
	) {
		fail(
			"P15_RESULTS_COUNTS",
			`summary must be ${JSON.stringify(EXPECTED_SUMMARY)}`,
		);
	}
	if (notGreen)
		fail("P15_RESULTS_NOT_GREEN", "failed, skipped or todo result present");
	if (results.size !== ALL_ASSERTIONS.length) {
		fail(
			"P15_RESULTS_IDENTITY_MISMATCH",
			`expected ${ALL_ASSERTIONS.length} assertions; got ${results.size}`,
		);
	}
	for (const name of ALL_ASSERTIONS.map((entry) => entry.name)) {
		if (!results.has(name))
			fail("P15_RESULTS_IDENTITY_MISMATCH", `missing assertion ${name}`);
	}
	for (const name of results.keys()) {
		if (!ASSERTION_BY_NAME.has(name))
			fail("P15_RESULTS_IDENTITY_MISMATCH", `unexpected assertion ${name}`);
	}
	return {
		execution,
		planCount: plan,
		summary: { ...EXPECTED_SUMMARY },
		mandatory: [...MANDATORY_IDS],
		strictConsumers: [...STRICT_IDS],
	};
}

function validateConsumers(actualConsumers, expectedConsumers, environment) {
	if (
		!actualConsumers ||
		!expectedConsumers ||
		Object.keys(actualConsumers).sort().join(",") !== "npm,pnpm"
	) {
		fail(
			"P15_ARTIFACT_MISMATCH",
			"strict consumer evidence is missing or malformed",
		);
	}
	for (const manager of ["npm", "pnpm"]) {
		const actual = actualConsumers[manager];
		const expected = expectedConsumers[manager];
		if (!actual || !expected)
			fail("P15_ARTIFACT_MISMATCH", `${manager} evidence missing`);
		const version =
			manager === "npm" ? environment?.npm_version : environment?.pnpm_version;
		const artifactKeys = [
			"manager_version",
			"tarball_sha256",
			"tarball_bytes",
			"lockfile",
			"lockfile_sha256",
		];
		if (
			artifactKeys.some((key) => actual[key] !== expected[key]) ||
			actual.manager_version !== version ||
			!isHex(actual.tarball_sha256, 64) ||
			!isHex(actual.lockfile_sha256, 64) ||
			!isHex(actual.lockfile_raw_sha256, 64) ||
			!(actual.tarball_bytes > 0)
		) {
			fail("P15_ARTIFACT_MISMATCH", `${manager} artifact mismatch`);
		}
		if (
			actual.lockfile !==
			(manager === "npm" ? "package-lock.json" : "pnpm-lock.yaml")
		) {
			fail("P15_LOCK_MISMATCH", `${manager} lockfile name mismatch`);
		}
		const graphKeys = ["graph_sha256", "graph_node_count"];
		if (
			graphKeys.some((key) => actual[key] !== expected[key]) ||
			!isHex(actual.graph_raw_sha256, 64) ||
			!isHex(actual.graph_sha256, 64) ||
			!(actual.graph_node_count > 0)
		) {
			fail("P15_GRAPH_MISMATCH", `${manager} graph mismatch`);
		}
	}
}

export function validateProof(proof, expected = {}) {
	if (proof?.schema !== P15_SCHEMA || proof?.predicate !== "P-15") {
		fail("P15_PROOF_SCHEMA", "proof schema or predicate mismatch");
	}
	if (!["EXECUTED", "NOT_APPLICABLE"].includes(proof.outcome)) {
		fail("P15_PROOF_OUTCOME", "proof outcome is invalid");
	}
	if (
		proof.applicability?.independently_verified !== true ||
		!proof.applicability?.reason ||
		(proof.outcome === "NOT_APPLICABLE" &&
			proof.applicability?.classification !== "NOT_APPLICABLE") ||
		(proof.outcome === "EXECUTED" &&
			proof.applicability?.classification !== "EXECUTION_REQUIRED") ||
		(expected.applicability &&
			!sameJson(proof.applicability, {
				...expected.applicability,
				independently_verified: true,
			}))
	) {
		fail(
			"P15_PROOF_CLASSIFICATION",
			"proof applicability classification is invalid",
		);
	}
	if (
		!expected.identifiers ||
		!sameJson(proof.identifiers, expected.identifiers)
	) {
		fail(
			"P15_IDENTIFIER_MISMATCH",
			"repository/run/attempt/job identity mismatch",
		);
	}
	const revision = proof.revision;
	if (
		!revision ||
		revision.head_tree_equals_checked_out_tree !==
			(revision.head_tree === revision.checked_out_tree) ||
		(revision.candidate_credit &&
			(revision.execution_commit !== revision.head_commit ||
				revision.execution_tree !== revision.head_tree)) ||
		(revision.candidate_scope === "local" &&
			revision.candidate_credit !== false) ||
		(revision.checkout_kind === "pull_request_merge" &&
			!(
				revision.merge_relation ===
					(revision.head_tree_equals_checked_out_tree
						? "head_tree_shadow"
						: "integrated_merge") &&
				(revision.head_tree_equals_checked_out_tree
					? revision.candidate_credit === true &&
						revision.candidate_scope === "pr_head" &&
						revision.execution_commit === revision.head_commit &&
						revision.execution_tree === revision.head_tree
					: revision.candidate_credit === false &&
						revision.candidate_scope === "merge_integration" &&
						revision.execution_commit === revision.merge_commit &&
						revision.execution_tree === revision.checked_out_tree)
			)) ||
		(expected.revision && !sameJson(revision, expected.revision))
	) {
		fail(
			"P15_TREE_MISMATCH",
			"checked-out/head/execution revision relation mismatch",
		);
	}
	const files = proof.artifacts?.files ?? {};
	const manifest = sha256(
		Object.entries(files)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([file, digest]) => `${file}\0${digest}\n`)
			.join(""),
	);
	if (
		manifest !== proof.artifacts?.manifest_sha256 ||
		!files[".github/workflows/build.yml"] ||
		(proof.outcome === "EXECUTED" && !files[TEST_FILE]) ||
		(expected.artifacts && !sameJson(proof.artifacts, expected.artifacts))
	) {
		fail("P15_ARTIFACT_MISMATCH", "bound artifact digest mismatch");
	}
	if (
		!proof.inputs ||
		Object.values(proof.inputs).some((value) => !isHex(value, 64)) ||
		(expected.inputs && !sameJson(proof.inputs, expected.inputs))
	) {
		fail("P15_LOCK_MISMATCH", "lockfile or installed metadata digest mismatch");
	}
	const graph = proof.graph;
	if (
		graph?.manager !== "pnpm" ||
		graph?.exit_code !== 0 ||
		!isHex(graph?.raw_sha256, 64) ||
		!isHex(graph?.normalized_sha256, 64) ||
		!(graph?.node_count > 0) ||
		(expected.graph && !sameJson(graph, expected.graph))
	) {
		fail("P15_GRAPH_MISMATCH", "resolved CI graph digest mismatch");
	}
	const environment = proof.environment;
	if (
		!environment ||
		!/^v24\./.test(environment.node_version ?? "") ||
		!environment.npm_version ||
		!environment.pnpm_version ||
		environment.sha256 !== sha256(canonicalJson(environment.values)) ||
		(expected.environment && !sameJson(environment, expected.environment))
	) {
		fail("P15_ENVIRONMENT_MISMATCH", "execution environment mismatch");
	}
	const binding = proof.binding;
	if (
		!/^[0-9a-f]{32}$/.test(binding?.nonce ?? "") ||
		!isHex(binding?.preflight_sha256, 64) ||
		!isHex(binding?.context_sha256, 64) ||
		!expected.binding ||
		!sameJson(binding, expected.binding)
	) {
		fail("P15_REPLAYED_PROOF", "proof binding nonce/context mismatch");
	}
	const generated = Date.parse(proof.generated_at);
	if (!Number.isFinite(generated))
		fail("P15_STALE_PROOF", "generated_at is invalid");
	if (expected.now_ms !== undefined) {
		const maxAge = expected.max_age_ms ?? 60 * 60 * 1000;
		if (
			generated > expected.now_ms + 5000 ||
			expected.now_ms - generated > maxAge
		) {
			fail("P15_STALE_PROOF", "proof generated_at is outside freshness window");
		}
	}
	if (proof.outcome === "NOT_APPLICABLE") {
		if (proof.execution !== null || expected.execution !== null) {
			fail(
				"P15_PROOF_CLASSIFICATION",
				"NOT APPLICABLE proof must not claim execution",
			);
		}
		return proof;
	}
	if (proof.external_evidence?.packed_matrix !== "SEPARATE_REVIEW_REQUIRED") {
		fail("P15_EXTERNAL_BOUNDARY", "packed matrix linkage must remain separate");
	}
	const execution = proof.execution;
	const expectedExecution = expected.execution;
	if (
		!execution ||
		!expectedExecution ||
		execution.package !== "WP-L5-DEP-COMPAT" ||
		execution.test_file !== TEST_FILE ||
		execution.exit_code !== 0 ||
		!isHex(execution.events_sha256, 64) ||
		execution.source_commit !== revision.execution_commit ||
		execution.source_tree !== revision.execution_tree ||
		execution.plan_count !== ALL_ASSERTIONS.length ||
		!sameJson(execution.summary, EXPECTED_SUMMARY)
	) {
		fail(
			"P15_RESULT_INVALID",
			"execution result fields are incomplete or invalid",
		);
	}
	if (
		execution.events_sha256 !== expectedExecution.events_sha256 ||
		execution.source_commit !== expectedExecution.source_commit ||
		execution.source_tree !== expectedExecution.source_tree ||
		execution.exit_code !== expectedExecution.exit_code
	) {
		fail(
			"P15_RESULTS_REPLAYED",
			"execution result does not match recorded evidence",
		);
	}
	if (
		execution.started_at !== expectedExecution.started_at ||
		execution.finished_at !== expectedExecution.finished_at
	) {
		fail(
			"P15_STALE_PROOF",
			"execution timestamps do not match recorded evidence",
		);
	}
	const started = Date.parse(execution.started_at);
	const finished = Date.parse(execution.finished_at);
	if (
		!Number.isFinite(started) ||
		!Number.isFinite(finished) ||
		started > finished ||
		generated < finished
	) {
		fail("P15_STALE_PROOF", "execution timestamps are inconsistent");
	}
	if (
		!sameJson(execution.mandatory, MANDATORY_IDS) ||
		!sameJson(execution.strict_consumers, STRICT_IDS)
	) {
		fail("P15_RESULTS_IDENTITY_MISMATCH", "assertion inventory mismatch");
	}
	validateConsumers(
		execution.consumers,
		expectedExecution.consumers,
		environment,
	);
	return proof;
}

function repoSnapshot(repoRoot, env, baseline) {
	const workflow = readFileSync(
		join(repoRoot, ".github/workflows/build.yml"),
		"utf8",
	);
	verifyWorkflowWiring(workflow, { baseline });
	const applicability = classifyApplicability(repoRoot, {
		baseline,
		scope: env.P15_SCOPE,
	});
	if (
		applicability.classification === "EXECUTION_REQUIRED" &&
		!existsSync(join(repoRoot, TEST_FILE))
	) {
		fail(
			"P15_REQUIRED_TEST_MISSING",
			"DEP-COMPAT execution required but test file is missing",
		);
	}
	const event = parseEvent(env);
	const revision = captureRevision(repoRoot, env, event);
	const identifiers = captureIdentifiers(repoRoot, env, event);
	const artifacts = captureArtifacts(
		repoRoot,
		revision,
		applicability.classification,
	);
	return { applicability, revision, identifiers, artifacts };
}

function runPreflight() {
	const env = process.env;
	const repoRoot = resolve(env.GITHUB_WORKSPACE || process.cwd());
	const baseline = env.L5_BASELINE || DEFAULT_L5_BASELINE;
	const snapshot = repoSnapshot(repoRoot, env, baseline);
	const directory = proofDirectory(env);
	freshProofDirectory(directory);
	const record = {
		schema: P15_PREFLIGHT_SCHEMA,
		created_at: new Date().toISOString(),
		nonce: randomBytes(16).toString("hex"),
		baseline,
		...snapshot,
	};
	writeJson(join(directory, "preflight.json"), record);
	appendEnv(env.GITHUB_ENV, {
		DEP_COMPAT_P15_DIR: directory,
		DEP_COMPAT_P15_CLASSIFICATION: snapshot.applicability.classification,
		DEP_COMPAT_P15_SCOPE: env.P15_SCOPE ?? "",
		DEP_COMPAT_P15_RUN_AT_PR_HEAD: snapshot.revision.run_at_pr_head ? "1" : "0",
		DEP_COMPAT_P15_EXECUTION_COMMIT: snapshot.revision.execution_commit,
		DEP_COMPAT_P15_CHECKOUT_COMMIT: snapshot.revision.checked_out_commit,
	});
	console.log(
		`DEP-COMPAT P-15 preflight ok classification=${snapshot.applicability.classification} scope=${snapshot.revision.candidate_scope} execution=${snapshot.revision.execution_commit.slice(0, 12)}`,
	);
}

function runCapture() {
	const env = process.env;
	const repoRoot = resolve(env.GITHUB_WORKSPACE || process.cwd());
	const directory = proofDirectory(env);
	const preflight = readRecord(
		directory,
		"preflight.json",
		P15_PREFLIGHT_SCHEMA,
		"P15_PREFLIGHT_MISSING",
	);
	const snapshot = repoSnapshot(repoRoot, env, preflight.value.baseline);
	assertSame(
		snapshot.applicability,
		preflight.value.applicability,
		"P15_APPLICABILITY_DRIFT",
		"classification changed after install",
	);
	assertSame(
		snapshot.revision,
		preflight.value.revision,
		"P15_REVISION_DRIFT",
		"revision changed after preflight",
	);
	assertSame(
		snapshot.identifiers,
		preflight.value.identifiers,
		"P15_REVISION_DRIFT",
		"identifiers changed after preflight",
	);
	assertSame(
		snapshot.artifacts,
		preflight.value.artifacts,
		"P15_ARTIFACT_DRIFT",
		"bound inputs changed after preflight",
	);
	const context = {
		schema: P15_CONTEXT_SCHEMA,
		captured_at: new Date().toISOString(),
		nonce: preflight.value.nonce,
		preflight_sha256: preflight.sha256,
		baseline: preflight.value.baseline,
		...snapshot,
		environment: captureEnvironment(repoRoot, env),
		inputs: captureInputs(repoRoot),
		graph: captureGraph(repoRoot, join(directory, "root-graph.json")),
	};
	const contextFile = join(directory, "context.json");
	writeJson(contextFile, context);
	const contextSha = sha256(readFileSync(contextFile));
	appendEnv(env.GITHUB_OUTPUT, { context_sha256: contextSha });
	console.log(
		`DEP-COMPAT P-15 capture ok graph=${context.graph.normalized_sha256.slice(0, 16)} lock=${context.inputs.pnpm_lock_sha256.slice(0, 16)} context=${contextSha.slice(0, 16)}`,
	);
}

function rehashFile(file, expectedSha, code, label) {
	if (!existsSync(file)) fail(code, `${label} is missing`);
	const bytes = readFileSync(file);
	const actual = sha256(bytes);
	if (expectedSha && actual !== expectedSha)
		fail(code, `${label} digest mismatch`);
	return { bytes, sha256: actual };
}

function assertGraphPathsRelative(value, key = "") {
	if (typeof value === "string") {
		if (
			key === "path" &&
			(value.startsWith("/") || /^[A-Za-z]:[\\/]/.test(value))
		) {
			fail("P15_PRIVATE_PATH", "consumer graph contains an absolute path");
		}
		return;
	}
	if (Array.isArray(value)) {
		for (const item of value) assertGraphPathsRelative(item, key);
		return;
	}
	if (value && typeof value === "object") {
		for (const [childKey, child] of Object.entries(value))
			assertGraphPathsRelative(child, childKey);
	}
}

function assertLockfileHasNoAbsoluteFilePaths(bytes, label) {
	const text = bytes.toString("utf8");
	if (
		/(?:^|\n)\s*(?:path|resolved|tarball):\s*['"]?file:\/(?!\/)/m.test(text)
	) {
		fail("P15_PRIVATE_PATH", `${label} contains an absolute file path`);
	}
}

function readConsumerRecord(directory, manager, revision, environment) {
	const meta = readJson(
		join(directory, `consumer-${manager}.json`),
		"P15_CONSUMER_EVIDENCE_MISSING",
	);
	if (meta?.schema !== P15_CONSUMER_SCHEMA || meta?.manager !== manager) {
		fail(
			"P15_CONSUMER_EVIDENCE_INVALID",
			`${manager} consumer metadata schema mismatch`,
		);
	}
	const expectedLock =
		manager === "npm" ? "package-lock.json" : "pnpm-lock.yaml";
	const expectedVersion =
		manager === "npm" ? environment.npm_version : environment.pnpm_version;
	if (
		meta.lockfile !== expectedLock ||
		meta.manager_version !== expectedVersion ||
		meta.repo_commit !== revision.execution_commit ||
		meta.repo_tree !== revision.execution_tree ||
		!isHex(meta.tarball_sha256, 64) ||
		!isHex(meta.lockfile_sha256, 64) ||
		!isHex(meta.lockfile_raw_sha256, 64) ||
		!isHex(meta.graph_sha256, 64) ||
		!isHex(meta.graph_raw_sha256, 64) ||
		!(meta.tarball_bytes > 0) ||
		!(meta.graph_node_count > 0)
	) {
		fail(
			"P15_CONSUMER_EVIDENCE_INVALID",
			`${manager} consumer metadata mismatch`,
		);
	}
	return {
		manager_version: meta.manager_version,
		tarball_sha256: meta.tarball_sha256,
		tarball_bytes: meta.tarball_bytes,
		lockfile: expectedLock,
		lockfile_sha256: meta.lockfile_sha256,
		lockfile_raw_sha256: meta.lockfile_raw_sha256,
		graph_raw_sha256: meta.graph_raw_sha256,
		graph_sha256: meta.graph_sha256,
		graph_node_count: meta.graph_node_count,
	};
}

function verifyConsumerEvidence(directory, manager, environment) {
	const tarballFile = join(directory, `consumer-${manager}-tarball.tgz`);
	const lockFile = join(directory, `consumer-${manager}-lock`);
	const graphFile = join(directory, `consumer-${manager}-graph.json`);
	const tarball = rehashFile(
		tarballFile,
		null,
		"P15_ARTIFACT_MISMATCH",
		`${manager} tarball`,
	);
	const lock = rehashFile(
		lockFile,
		null,
		"P15_LOCK_MISMATCH",
		`${manager} lockfile`,
	);
	const graph = rehashFile(
		graphFile,
		null,
		"P15_GRAPH_MISMATCH",
		`${manager} graph`,
	);
	assertLockfileHasNoAbsoluteFilePaths(lock.bytes, `${manager} lockfile`);
	if (
		tarball.bytes.length < 2 ||
		tarball.bytes[0] !== 0x1f ||
		tarball.bytes[1] !== 0x8b
	) {
		fail("P15_ARTIFACT_MISMATCH", `${manager} tarball bytes are invalid`);
	}
	let parsedGraph;
	try {
		parsedGraph = JSON.parse(graph.bytes.toString("utf8"));
	} catch (error) {
		fail(
			"P15_GRAPH_MISMATCH",
			`${manager} graph is unparseable: ${error.message}`,
		);
	}
	assertGraphPathsRelative(parsedGraph);
	const count = dependencyNodeCount(parsedGraph);
	const expectedLock =
		manager === "npm" ? "package-lock.json" : "pnpm-lock.yaml";
	const expectedVersion =
		manager === "npm" ? environment.npm_version : environment.pnpm_version;
	if (!(count > 0))
		fail("P15_CONSUMER_EVIDENCE_INVALID", `${manager} graph is empty`);
	return {
		manager_version: expectedVersion,
		tarball_sha256: tarball.sha256,
		tarball_bytes: tarball.bytes.length,
		lockfile: expectedLock,
		lockfile_sha256: lock.sha256,
		graph_sha256: graph.sha256,
		graph_node_count: count,
	};
}

function runFinalize() {
	const env = process.env;
	const repoRoot = resolve(env.GITHUB_WORKSPACE || process.cwd());
	const directory = proofDirectory(env);
	const preflight = readRecord(
		directory,
		"preflight.json",
		P15_PREFLIGHT_SCHEMA,
		"P15_PREFLIGHT_MISSING",
	);
	const context = readRecord(
		directory,
		"context.json",
		P15_CONTEXT_SCHEMA,
		"P15_CONTEXT_MISSING",
	);
	if (
		context.value.preflight_sha256 !== preflight.sha256 ||
		context.value.nonce !== preflight.value.nonce
	) {
		fail(
			"P15_REPLAYED_PROOF",
			"context does not bind the current preflight record",
		);
	}
	if (!isHex(env.DEP_COMPAT_P15_CONTEXT_SHA256, 64)) {
		fail(
			"P15_CONTEXT_BINDING_MISSING",
			"context digest was not supplied by capture step output",
		);
	}
	if (context.sha256 !== env.DEP_COMPAT_P15_CONTEXT_SHA256) {
		fail(
			"P15_REPLAYED_PROOF",
			"context digest does not match capture step output",
		);
	}
	const snapshot = repoSnapshot(repoRoot, env, preflight.value.baseline);
	assertSame(
		snapshot.applicability,
		context.value.applicability,
		"P15_APPLICABILITY_DRIFT",
		"classification changed before finalization",
	);
	assertSame(
		snapshot.revision,
		context.value.revision,
		"P15_REVISION_DRIFT",
		"checked-out revision was not restored",
	);
	assertSame(
		snapshot.identifiers,
		context.value.identifiers,
		"P15_REVISION_DRIFT",
		"run identity changed",
	);
	assertSame(
		snapshot.artifacts,
		context.value.artifacts,
		"P15_ARTIFACT_DRIFT",
		"bound inputs changed during execution",
	);
	const environment = captureEnvironment(repoRoot, env);
	assertSame(
		environment,
		context.value.environment,
		"P15_ENVIRONMENT_DRIFT",
		"CI environment or tools changed",
	);
	const inputs = captureInputs(repoRoot);
	assertSame(
		inputs,
		context.value.inputs,
		"P15_LOCK_MISMATCH",
		"CI lock or installed metadata drifted",
	);
	const savedRootGraph = rehashFile(
		join(directory, "root-graph.json"),
		context.value.graph.normalized_sha256,
		"P15_GRAPH_MISMATCH",
		"recorded CI graph",
	);
	const graph = captureGraph(repoRoot);
	if (
		graph.normalized_sha256 !== context.value.graph.normalized_sha256 ||
		graph.node_count !== context.value.graph.node_count ||
		!(graph.node_count > 0)
	) {
		fail("P15_GRAPH_MISMATCH", "resolved CI graph drifted during execution");
	}
	let execution = null;
	let expectedExecution = null;
	if (snapshot.applicability.classification === "EXECUTION_REQUIRED") {
		const eventsFile = join(directory, "test-events.ndjson");
		const exitFile = join(directory, "test-exit");
		const startedFile = join(directory, "test-started-at");
		const finishedFile = join(directory, "test-finished-at");
		for (const file of [eventsFile, exitFile, startedFile, finishedFile]) {
			if (!existsSync(file))
				fail("P15_RESULTS_INCOMPLETE", `${file} is missing`);
		}
		const exitCode = Number(readFileSync(exitFile, "utf8").trim());
		if (exitCode !== 0)
			fail("P15_PROCESS_EXIT", `DEP-COMPAT process exited ${exitCode}`);
		const startedAt = readFileSync(startedFile, "utf8").trim();
		const finishedAt = readFileSync(finishedFile, "utf8").trim();
		const started = Date.parse(startedAt);
		const finished = Date.parse(finishedAt);
		const captured = Date.parse(context.value.captured_at);
		const now = Date.now();
		if (
			!Number.isFinite(started) ||
			!Number.isFinite(finished) ||
			started > finished ||
			started < captured - 5000 ||
			finished > now + 5000
		) {
			fail("P15_STALE_PROOF", "execution timestamps are not fresh");
		}
		const eventsBytes = readFileSync(eventsFile);
		const parsed = parseNodeTestEvents(eventsBytes.toString("utf8"), {
			contextSha256: context.sha256,
			nonce: context.value.nonce,
			expectedFile: TEST_FILE,
			expectedCommit: snapshot.revision.execution_commit,
			expectedTree: snapshot.revision.execution_tree,
		});
		const recordedConsumers = {
			npm: readConsumerRecord(directory, "npm", snapshot.revision, environment),
			pnpm: readConsumerRecord(
				directory,
				"pnpm",
				snapshot.revision,
				environment,
			),
		};
		const verifiedConsumers = {
			npm: verifyConsumerEvidence(directory, "npm", environment),
			pnpm: verifyConsumerEvidence(directory, "pnpm", environment),
		};
		execution = {
			package: "WP-L5-DEP-COMPAT",
			test_file: TEST_FILE,
			exit_code: exitCode,
			started_at: startedAt,
			finished_at: finishedAt,
			events_sha256: sha256(eventsBytes),
			source_commit: parsed.execution.commit,
			source_tree: parsed.execution.tree,
			summary: parsed.summary,
			plan_count: parsed.planCount,
			mandatory: parsed.mandatory,
			strict_consumers: parsed.strictConsumers,
			consumers: recordedConsumers,
		};
		expectedExecution = {
			package: "WP-L5-DEP-COMPAT",
			test_file: TEST_FILE,
			exit_code: exitCode,
			started_at: startedAt,
			finished_at: finishedAt,
			events_sha256: sha256(eventsBytes),
			source_commit: parsed.execution.commit,
			source_tree: parsed.execution.tree,
			summary: parsed.summary,
			plan_count: parsed.planCount,
			mandatory: parsed.mandatory,
			strict_consumers: parsed.strictConsumers,
			consumers: verifiedConsumers,
		};
	} else if (existsSync(join(directory, "test-events.ndjson"))) {
		fail(
			"P15_UNEXPECTED_EXECUTION",
			"NOT APPLICABLE proof found execution evidence",
		);
	}
	const proof = {
		schema: P15_SCHEMA,
		predicate: "P-15",
		generated_at: new Date().toISOString(),
		outcome:
			snapshot.applicability.classification === "NOT_APPLICABLE"
				? "NOT_APPLICABLE"
				: "EXECUTED",
		applicability: { ...snapshot.applicability, independently_verified: true },
		identifiers: snapshot.identifiers,
		revision: snapshot.revision,
		environment,
		artifacts: snapshot.artifacts,
		inputs,
		graph,
		execution,
		binding: {
			nonce: context.value.nonce,
			preflight_sha256: preflight.sha256,
			context_sha256: context.sha256,
		},
		external_evidence: {
			packed_matrix: "SEPARATE_REVIEW_REQUIRED",
			note: "External packed matrix linkage is reviewed separately from CI proof.",
		},
	};
	validateProof(proof, {
		applicability: snapshot.applicability,
		identifiers: snapshot.identifiers,
		revision: snapshot.revision,
		artifacts: snapshot.artifacts,
		inputs,
		graph,
		environment,
		binding: {
			nonce: context.value.nonce,
			preflight_sha256: sha256(preflight.bytes),
			context_sha256: sha256(context.bytes),
		},
		execution: expectedExecution,
		now_ms: Date.now(),
		max_age_ms: 60 * 60 * 1000,
	});
	writeJson(join(directory, "proof.json"), proof);
	const files = {
		root_pnpm_lock: readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8"),
		root_graph: savedRootGraph.bytes.toString("utf8"),
	};
	if (execution) {
		for (const manager of ["npm", "pnpm"]) {
			files[`consumer_${manager}_lock`] = readFileSync(
				join(directory, `consumer-${manager}-lock`),
				"utf8",
			);
			files[`consumer_${manager}_graph`] = readFileSync(
				join(directory, `consumer-${manager}-graph.json`),
				"utf8",
			);
		}
	}
	for (const [name, content] of Object.entries(files)) {
		if (
			content.includes(repoRoot) ||
			content.includes(realpathSync(repoRoot))
		) {
			fail("P15_PRIVATE_PATH", `${name} contains the workspace path`);
		}
	}
	const rawBundle = Buffer.from(
		JSON.stringify({
			schema: "suntory.dep-compat.p15-retrieval.v1",
			proof,
			files,
		}),
	);
	const gzipBundle = gzipSync(rawBundle, { level: 9 });
	const chunkSize = 20000;
	const encoded = gzipBundle.toString("base64");
	const chunks = [];
	for (let index = 0; index < encoded.length; index += chunkSize)
		chunks.push(encoded.slice(index, index + chunkSize));
	console.log(`P15_PROOF_JSON ${JSON.stringify(proof)}`);
	console.log(
		`P15_PROOF_BUNDLE sha256=${sha256(gzipBundle)} raw_bytes=${rawBundle.length} gzip_bytes=${gzipBundle.length} chunk_chars=${chunkSize} chunks=${chunks.length}`,
	);
	for (const [index, chunk] of chunks.entries()) {
		console.log(
			`P15_PROOF_CHUNK ${String(index + 1).padStart(3, "0")}/${String(chunks.length).padStart(3, "0")} ${chunk}`,
		);
	}
}

async function main() {
	const mode = process.argv[2];
	if (mode === "preflight") return runPreflight();
	if (mode === "capture") return runCapture();
	if (mode === "finalize") return runFinalize();
	fail(
		"P15_USAGE",
		"usage: dep-compat-ci-proof.mjs <preflight|capture|finalize>",
	);
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	Promise.resolve()
		.then(main)
		.catch((error) => {
			console.error(
				error instanceof P15Error ? error.message : (error.stack ?? error),
			);
			process.exitCode = 1;
		});
}
