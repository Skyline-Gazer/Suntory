#!/usr/bin/env node
import { execFileSync } from "node:child_process";
/**
 * Fail-closed workspace binding checks for dispatch preflight.
 * Exit codes are stable named failures (not generic non-zero only).
 */
import { readFileSync } from "node:fs";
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
};

function fail(code, name, detail) {
	console.error(`CHECK_FAIL:${name}:${detail}`);
	process.exit(code);
}

function parseArgs(argv) {
	const out = { binding: null, worktree: process.cwd() };
	for (let i = 2; i < argv.length; i++) {
		if (argv[i] === "--binding" && argv[i + 1]) {
			out.binding = argv[++i];
		} else if (argv[i] === "--worktree" && argv[i + 1]) {
			out.worktree = resolve(argv[++i]);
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

function lsRemoteDevSha(fetchUrl) {
	const out = execFileSync("git", ["ls-remote", fetchUrl, "refs/heads/dev"], {
		encoding: "utf8",
	});
	const line = out.trim().split("\n")[0];
	if (!line) {
		throw new Error("empty ls-remote for dev");
	}
	return line.split(/\s+/)[0];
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

function isLineageExempt(worktree, record) {
	const exempt = [
		...(record.lineage_exempt_roots ?? []),
		...(record.archive_locations ?? []),
	];
	return exempt.some(
		(root) => worktree === root || worktree.startsWith(`${root}/`),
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

const { binding: bindingArg, worktree } = parseArgs(process.argv);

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

const disallowedRaw = record.disallowed_for_product_development ?? [];
const disallowed = disallowedRaw.map((entry) =>
	typeof entry === "string" ? entry : entry.path,
);
if (
	disallowed.some(
		(root) => worktree === root || worktree.startsWith(`${root}/`),
	)
) {
	const entry = disallowedRaw.find(
		(e) =>
			(typeof e === "string" ? e : e.path) === worktree ||
			worktree.startsWith(`${typeof e === "string" ? e : e.path}/`),
	);
	const reason =
		entry && typeof entry === "object" && entry.reason
			? entry.reason
			: "listed";
	fail(
		EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT,
		"DISALLOWED_FOR_PRODUCT_DEVELOPMENT",
		`worktree=${worktree} reason=${reason}`,
	);
}

const allowed = record.allowed_worktree_roots ?? [];
const okPath = allowed.some(
	(root) => worktree === root || worktree.startsWith(`${root}/`),
);
if (!okPath) {
	fail(
		EXIT.WORKTREE_PATH_NOT_ALLOWED,
		"WORKTREE_PATH_NOT_ALLOWED",
		`worktree=${worktree}`,
	);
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

if (!isLineageExempt(worktree, record)) {
	if (!sharesProductLineage(worktree, record.product_baseline.commit_sha)) {
		fail(
			EXIT.WORKTREE_LINEAGE_UNRELATED,
			"WORKTREE_LINEAGE_UNRELATED",
			`head=${git(worktree, ["rev-parse", "HEAD"])} product_dev=${record.product_baseline.commit_sha}`,
		);
	}
}

console.log(`CHECK_OK:workspace_binding binding=${bindingPath}`);
process.exit(EXIT.OK);
