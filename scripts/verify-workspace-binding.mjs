#!/usr/bin/env node
import { execFileSync } from "node:child_process";
/**
 * Fail-closed workspace binding checks for dispatch preflight.
 * Exit codes are stable named failures (not generic non-zero only).
 *
 * Identity validation runs by default. Pass --execution-ready (optional --wp <id>)
 * for WP execution readiness (dirty tree, unpushed commits, per-WP baseline).
 */
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

const EXIT = {
	OK: 0,
	BINDING_RECORD_MISSING: 10,
	REPOSITORY_IDENTITY_MISMATCH: 11,
	WORKTREE_PATH_NOT_ALLOWED: 12,
	PRODUCT_DEV_SHA_DRIFT: 13,
	WORKTREE_LINEAGE_UNRELATED: 14,
	DISALLOWED_FOR_PRODUCT_DEVELOPMENT: 15,
	WORKTREE_NOT_A_REPOSITORY: 16,
	REPOSITORY_NUMERIC_ID_MISMATCH: 17,
	PRODUCT_DEV_TREE_DRIFT: 18,
	MAIN_TREE_DRIFT: 19,
	AUDIT_REA_2026_12_TREE_DRIFT: 20,
	AUDIT_AND_ANALYSIS_TREE_DRIFT: 21,
	RECORDED_COMMIT_TREE_UNRESOLVABLE: 22,
	GIT_COMMON_DIRECTORY_MISMATCH: 23,
	REPOSITORY_PUSH_REMOTE_MISMATCH: 24,
	WP_EXECUTION_READINESS_DIRTY: 25,
	WP_EXECUTION_READINESS_UNPUSHED: 26,
	WP_EXECUTION_BASELINE_HEAD_DRIFT: 27,
	WP_EXECUTION_BASELINE_TREE_DRIFT: 28,
	WP_EXECUTION_BASELINE_REMOTE_DRIFT: 29,
	WP_EXECUTION_READINESS_STATUS_UNAVAILABLE: 30,
	WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE: 31,
	WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE: 32,
};

function fail(code, name, detail) {
	console.error(`CHECK_FAIL:${name}:${detail}`);
	process.exit(code);
}

function parseArgs(argv) {
	const out = {
		binding: null,
		worktree: process.cwd(),
		executionReady: false,
		wp: null,
	};
	for (let i = 2; i < argv.length; i++) {
		if (argv[i] === "--binding" && argv[i + 1]) {
			out.binding = argv[++i];
		} else if (argv[i] === "--worktree" && argv[i + 1]) {
			out.worktree = resolve(argv[++i]);
		} else if (argv[i] === "--execution-ready") {
			out.executionReady = true;
		} else if (argv[i] === "--wp" && argv[i + 1]) {
			out.wp = argv[++i];
		}
	}
	return out;
}

function git(worktree, args) {
	return execFileSync("git", ["-C", worktree, ...args], {
		encoding: "utf8",
	}).trim();
}

function gitTry(worktree, args) {
	try {
		return { ok: true, out: git(worktree, args) };
	} catch {
		return { ok: false, out: "" };
	}
}

function gitCapture(worktree, args) {
	try {
		const out = execFileSync("git", ["-C", worktree, ...args], {
			encoding: "utf8",
		}).trim();
		return { ok: true, status: 0, out };
	} catch (e) {
		const status = typeof e.status === "number" ? e.status : 1;
		const out = (e.stdout?.toString?.() ?? "").trim();
		return { ok: false, status, out };
	}
}

function realpathSafe(p) {
	try {
		return realpathSync(p);
	} catch {
		return resolve(p);
	}
}

function resolveGitCommonDir(worktree) {
	let common = git(worktree, ["rev-parse", "--git-common-dir"]);
	if (!common.startsWith("/")) {
		common = resolve(worktree, common);
	}
	return realpathSafe(common);
}

function lsRemoteRef(fetchUrl, ref) {
	const out = execFileSync("git", ["ls-remote", fetchUrl, ref], {
		encoding: "utf8",
	});
	const line = out.trim().split("\n").filter(Boolean)[0];
	if (!line) {
		throw new Error(`empty ls-remote for ${ref}`);
	}
	return line.split(/\s+/)[0];
}

function lsRemoteDevSha(fetchUrl) {
	return lsRemoteRef(fetchUrl, "refs/heads/dev");
}

function defaultBindingPath(recordDiscovery) {
	if (recordDiscovery?.default_relative_path_from_home) {
		return resolve(homedir(), recordDiscovery.default_relative_path_from_home);
	}
	return resolve(
		homedir(),
		"workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json",
	);
}

function resolveBindingPath(explicit) {
	if (explicit) {
		return resolve(explicit);
	}
	if (process.env.SUNTORY_WORKSPACE_BINDING) {
		return resolve(process.env.SUNTORY_WORKSPACE_BINDING);
	}
	if (process.env.SUNTORY_CONTINUITY_ROOT) {
		return resolve(
			process.env.SUNTORY_CONTINUITY_ROOT,
			"workspace-binding/workspace-binding.v1.json",
		);
	}
	return defaultBindingPath(null);
}

/** Authoritative on GitHub-hosted objects (matches QA remote verification). */
function resolveCommitTreeSha(owner, name, commitSha) {
	const out = execFileSync(
		"gh",
		[
			"api",
			`repos/${owner}/${name}/git/commits/${commitSha}`,
			"--jq",
			".tree.sha",
		],
		{ encoding: "utf8" },
	);
	const tree = out.trim();
	if (!tree) {
		throw new Error(`empty tree for commit ${commitSha}`);
	}
	return tree;
}

function verifyRecordedTree(
	record,
	checkName,
	exitCode,
	commitSha,
	expectedTreeSha,
) {
	let actual;
	try {
		actual = resolveCommitTreeSha(
			record.repository.owner,
			record.repository.name,
			commitSha,
		);
	} catch (e) {
		fail(
			EXIT.RECORDED_COMMIT_TREE_UNRESOLVABLE,
			"RECORDED_COMMIT_TREE_UNRESOLVABLE",
			`check=${checkName} commit=${commitSha} error=${e.message}`,
		);
	}
	if (actual !== expectedTreeSha) {
		fail(exitCode, checkName, `expected=${expectedTreeSha} actual=${actual}`);
	}
}

function isUnderRealRoot(realPath, realRoot) {
	return realPath === realRoot || realPath.startsWith(`${realRoot}/`);
}

function isLineageExempt(worktreeReal, record) {
	const exempt = [
		...(record.lineage_exempt_roots ?? []),
		...(record.archive_locations ?? []),
	];
	return exempt.some((root) =>
		isUnderRealRoot(worktreeReal, realpathSafe(root)),
	);
}

function sharesProductLineage(worktree, productDevSha) {
	const head = git(worktree, ["rev-parse", "HEAD"]);
	if (head === productDevSha) {
		return true;
	}
	if (
		gitTry(worktree, ["merge-base", "--is-ancestor", productDevSha, "HEAD"]).ok
	) {
		return true;
	}
	if (
		gitTry(worktree, ["merge-base", "--is-ancestor", "HEAD", productDevSha]).ok
	) {
		return true;
	}
	return false;
}

const HEADS_PREFIX = "refs/heads/";

function readConfigAllValues(worktree, key) {
	const res = gitCapture(worktree, ["config", "--get-all", key]);
	if (!res.ok) {
		if (res.status === 1) {
			return { kind: "absent" };
		}
		return { kind: "error" };
	}
	const values = res.out
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
	if (values.length === 0) {
		return { kind: "empty" };
	}
	return { kind: "values", values };
}

function readBranchShortName(worktree) {
	const sym = gitCapture(worktree, ["symbolic-ref", "--quiet", "HEAD"]);
	if (sym.ok) {
		if (!sym.out.startsWith(HEADS_PREFIX)) {
			fail(
				EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
				"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
				`unexpected_head_ref=${sym.out}`,
			);
		}
		return sym.out.slice(HEADS_PREFIX.length);
	}
	if (sym.status === 1) {
		return null;
	}
	fail(
		EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
		"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
		"symbolic-ref HEAD query failed",
	);
}

function verifyUnpushedWhenTracked(worktree) {
	const branchFirst = readBranchShortName(worktree);
	if (!branchFirst) {
		return;
	}

	const mergeKey = `branch.${branchFirst}.merge`;
	const remoteKey = `branch.${branchFirst}.remote`;
	const merge = readConfigAllValues(worktree, mergeKey);
	const remote = readConfigAllValues(worktree, remoteKey);

	const branchSecond = readBranchShortName(worktree);
	if (!branchSecond || branchSecond !== branchFirst) {
		fail(
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
			"branch_identity_changed_during_upstream_evidence",
		);
	}

	if (merge.kind === "error") {
		fail(
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
			`${mergeKey} query failed`,
		);
	}
	if (remote.kind === "error") {
		fail(
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
			`${remoteKey} query failed`,
		);
	}

	const mergeAbsent = merge.kind === "absent";
	const remoteAbsent = remote.kind === "absent";
	if (mergeAbsent && remoteAbsent) {
		return;
	}

	const mergeConfigured = merge.kind === "values";
	const remoteConfigured = remote.kind === "values";
	if (!(mergeConfigured && remoteConfigured)) {
		fail(
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
			"incomplete_branch_tracking_configuration",
		);
	}

	const upstream = gitTry(worktree, ["rev-parse", "--abbrev-ref", "@{u}"]);
	if (!upstream.ok) {
		fail(
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE",
			"upstream resolution failed",
		);
	}
	const ahead = gitTry(worktree, ["rev-list", "--count", "@{u}..HEAD"]);
	if (!ahead.ok) {
		fail(
			EXIT.WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE,
			"WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE",
			"rev-list ahead-count query failed",
		);
	}
	if (ahead.out && Number(ahead.out) > 0) {
		fail(
			EXIT.WP_EXECUTION_READINESS_UNPUSHED,
			"WP_EXECUTION_READINESS_UNPUSHED",
			`unpushed_commits=${ahead.out}`,
		);
	}
}

function verifyExecutionReadiness(worktree, record, wpId) {
	const status = gitTry(worktree, ["status", "--porcelain"]);
	if (!status.ok) {
		fail(
			EXIT.WP_EXECUTION_READINESS_STATUS_UNAVAILABLE,
			"WP_EXECUTION_READINESS_STATUS_UNAVAILABLE",
			"status --porcelain query failed",
		);
	}
	if (status.out) {
		fail(
			EXIT.WP_EXECUTION_READINESS_DIRTY,
			"WP_EXECUTION_READINESS_DIRTY",
			`porcelain_lines=${status.out.split("\n").filter(Boolean).length}`,
		);
	}

	verifyUnpushedWhenTracked(worktree);

	if (!wpId) {
		return;
	}

	const baselines = record.per_wp_execution_baselines ?? {};
	const baseline = baselines[wpId];
	if (!baseline) {
		fail(
			EXIT.WP_EXECUTION_BASELINE_HEAD_DRIFT,
			"WP_EXECUTION_BASELINE_HEAD_DRIFT",
			`wp=${wpId} no per_wp_execution_baselines entry`,
		);
	}

	let remoteSha;
	try {
		remoteSha = lsRemoteRef(
			record.repository.remotes.fetch,
			baseline.remote_ref,
		);
	} catch (e) {
		fail(
			EXIT.WP_EXECUTION_BASELINE_REMOTE_DRIFT,
			"WP_EXECUTION_BASELINE_REMOTE_DRIFT",
			`wp=${wpId} remote_ref=${baseline.remote_ref} error=${e.message}`,
		);
	}

	if (remoteSha !== baseline.commit_sha) {
		fail(
			EXIT.WP_EXECUTION_BASELINE_REMOTE_DRIFT,
			"WP_EXECUTION_BASELINE_REMOTE_DRIFT",
			`wp=${wpId} recorded=${baseline.commit_sha} remote=${remoteSha}`,
		);
	}

	const head = git(worktree, ["rev-parse", "HEAD"]);
	if (head !== baseline.commit_sha) {
		fail(
			EXIT.WP_EXECUTION_BASELINE_HEAD_DRIFT,
			"WP_EXECUTION_BASELINE_HEAD_DRIFT",
			`wp=${wpId} expected=${baseline.commit_sha} head=${head}`,
		);
	}

	const headTree = git(worktree, ["rev-parse", "HEAD^{tree}"]);
	if (baseline.tree_sha && headTree !== baseline.tree_sha) {
		fail(
			EXIT.WP_EXECUTION_BASELINE_TREE_DRIFT,
			"WP_EXECUTION_BASELINE_TREE_DRIFT",
			`wp=${wpId} expected=${baseline.tree_sha} actual=${headTree}`,
		);
	}
}

const {
	binding: bindingArg,
	worktree,
	executionReady,
	wp,
} = parseArgs(process.argv);

const bindingPath = resolveBindingPath(bindingArg);
let record;
try {
	record = JSON.parse(readFileSync(bindingPath, "utf8"));
} catch (e) {
	fail(
		EXIT.BINDING_RECORD_MISSING,
		"BINDING_RECORD_MISSING",
		`Cannot read ${bindingPath}: ${e.message}`,
	);
}

if (!gitTry(worktree, ["rev-parse", "--git-dir"]).ok) {
	fail(
		EXIT.WORKTREE_NOT_A_REPOSITORY,
		"WORKTREE_NOT_A_REPOSITORY",
		`worktree=${worktree}`,
	);
}

const worktreeReal = realpathSafe(worktree);

const disallowedRaw = record.disallowed_for_product_development ?? [];
for (const entry of disallowedRaw) {
	const pathRaw = typeof entry === "string" ? entry : entry.path;
	const pathReal = realpathSafe(pathRaw);
	if (isUnderRealRoot(worktreeReal, pathReal)) {
		const reason =
			entry && typeof entry === "object" && entry.reason
				? entry.reason
				: "listed";
		fail(
			EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT,
			"DISALLOWED_FOR_PRODUCT_DEVELOPMENT",
			`worktree=${worktreeReal} reason=${reason}`,
		);
	}
}

const allowed = record.allowed_worktree_roots ?? [];
const okPath = allowed.some((root) =>
	isUnderRealRoot(worktreeReal, realpathSafe(root)),
);
if (!okPath) {
	fail(
		EXIT.WORKTREE_PATH_NOT_ALLOWED,
		"WORKTREE_PATH_NOT_ALLOWED",
		`worktree=${worktreeReal}`,
	);
}

if (record.git_common_directory) {
	const expectedCommon = realpathSafe(record.git_common_directory);
	const actualCommon = resolveGitCommonDir(worktree);
	if (actualCommon !== expectedCommon) {
		fail(
			EXIT.GIT_COMMON_DIRECTORY_MISMATCH,
			"GIT_COMMON_DIRECTORY_MISMATCH",
			`expected=${expectedCommon} actual=${actualCommon}`,
		);
	}
}

let originUrl;
try {
	originUrl = git(worktree, ["remote", "get-url", "origin"]);
} catch (e) {
	fail(
		EXIT.WORKTREE_NOT_A_REPOSITORY,
		"WORKTREE_NOT_A_REPOSITORY",
		`no origin: ${e.message}`,
	);
}

const normalized = (u) => u.replace(/\.git$/, "");
if (normalized(originUrl) !== normalized(record.repository.remotes.fetch)) {
	fail(
		EXIT.REPOSITORY_IDENTITY_MISMATCH,
		"REPOSITORY_IDENTITY_MISMATCH",
		`origin=${originUrl} expected=${record.repository.remotes.fetch}`,
	);
}

const pushUrlExpected = record.repository.remotes.push;
if (pushUrlExpected) {
	let pushUrl;
	try {
		pushUrl = git(worktree, ["remote", "get-url", "--push", "origin"]);
	} catch (e) {
		fail(
			EXIT.REPOSITORY_PUSH_REMOTE_MISMATCH,
			"REPOSITORY_PUSH_REMOTE_MISMATCH",
			`no push url: ${e.message}`,
		);
	}
	if (normalized(pushUrl) !== normalized(pushUrlExpected)) {
		fail(
			EXIT.REPOSITORY_PUSH_REMOTE_MISMATCH,
			"REPOSITORY_PUSH_REMOTE_MISMATCH",
			`push=${pushUrl} expected=${pushUrlExpected}`,
		);
	}
}

let remoteNumericId;
try {
	const out = execFileSync(
		"gh",
		[
			"api",
			`repos/${record.repository.owner}/${record.repository.name}`,
			"--jq",
			".id",
		],
		{ encoding: "utf8" },
	);
	remoteNumericId = Number(out.trim());
} catch (e) {
	fail(
		EXIT.REPOSITORY_NUMERIC_ID_MISMATCH,
		"REPOSITORY_NUMERIC_ID_MISMATCH",
		`gh api failed: ${e.message}`,
	);
}
if (remoteNumericId !== record.repository.numeric_id) {
	fail(
		EXIT.REPOSITORY_NUMERIC_ID_MISMATCH,
		"REPOSITORY_NUMERIC_ID_MISMATCH",
		`remote_id=${remoteNumericId} record=${record.repository.numeric_id}`,
	);
}

let remoteDev;
try {
	remoteDev = lsRemoteDevSha(record.repository.remotes.fetch);
} catch (e) {
	fail(EXIT.PRODUCT_DEV_SHA_DRIFT, "PRODUCT_DEV_SHA_DRIFT", e.message);
}
if (remoteDev !== record.product_baseline.commit_sha) {
	fail(
		EXIT.PRODUCT_DEV_SHA_DRIFT,
		"PRODUCT_DEV_SHA_DRIFT",
		`remote_dev=${remoteDev} record=${record.product_baseline.commit_sha}`,
	);
}

verifyRecordedTree(
	record,
	"PRODUCT_DEV_TREE_DRIFT",
	EXIT.PRODUCT_DEV_TREE_DRIFT,
	record.product_baseline.commit_sha,
	record.product_baseline.tree_sha,
);

const other = record.other_remote_branches ?? {};
if (other.main) {
	verifyRecordedTree(
		record,
		"MAIN_TREE_DRIFT",
		EXIT.MAIN_TREE_DRIFT,
		other.main.commit_sha,
		other.main.tree_sha,
	);
}
if (other["audit/rea-2026-12"]) {
	const b = other["audit/rea-2026-12"];
	verifyRecordedTree(
		record,
		"AUDIT_REA_2026_12_TREE_DRIFT",
		EXIT.AUDIT_REA_2026_12_TREE_DRIFT,
		b.commit_sha,
		b.tree_sha,
	);
}
if (other["audit-and-analysis"]) {
	const b = other["audit-and-analysis"];
	verifyRecordedTree(
		record,
		"AUDIT_AND_ANALYSIS_TREE_DRIFT",
		EXIT.AUDIT_AND_ANALYSIS_TREE_DRIFT,
		b.commit_sha,
		b.tree_sha,
	);
}

if (!isLineageExempt(worktreeReal, record)) {
	if (!sharesProductLineage(worktree, record.product_baseline.commit_sha)) {
		fail(
			EXIT.WORKTREE_LINEAGE_UNRELATED,
			"WORKTREE_LINEAGE_UNRELATED",
			`head=${git(worktree, ["rev-parse", "HEAD"])} product_dev=${record.product_baseline.commit_sha}`,
		);
	}
}

console.log(`CHECK_OK:workspace_identity binding=${bindingPath}`);

if (executionReady) {
	verifyExecutionReadiness(worktree, record, wp);
	console.log("CHECK_OK:execution_readiness");
}

process.exit(EXIT.OK);
