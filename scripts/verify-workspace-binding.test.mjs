// WP-R01 Delta (GATE-R01 §D): regression and negative controls for
// scripts/verify-workspace-binding.mjs — identity validation vs execution
// readiness are exercised separately where the verifier only covers identity.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(fileURLToPath(import.meta.url), "..", "..");
const verifier = join(repoRoot, "scripts", "verify-workspace-binding.mjs");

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
};

const DEFAULT_BINDING = resolve(
	homedir(),
	"workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json",
);

const ACTIVE_DEV = "/home/ian/workspace/suntory-worktrees/l5-wp-07";
const R01_CONTEXT = "/home/ian/orca/workspaces/Suntory/r01-context";
const LEGACY_CANONICAL = "/home/ian/workspace/Suntory";
const OMP_UNRELATED = "/home/ian/.omp/wt/research-r02-Suntory";

const PRODUCT_DEV = "c8b3c13495d969da621df49d4135c0ec080cb7b3";
const FETCH_URL = "https://github.com/Skyline-Gazer/Suntory.git";
const PR124_BRANCH = "refs/heads/docs/workspace-binding-agents-r01";

function remoteBranchHead() {
	const out = execFileSync("git", ["ls-remote", FETCH_URL, PR124_BRANCH], {
		encoding: "utf8",
	}).trim();
	return out.split(/\s+/)[0];
}

function ghAvailable() {
	try {
		execFileSync("gh", ["auth", "status"], { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

function runVerifier({ binding, worktree, env = process.env }) {
	const args = [verifier, "--worktree", worktree];
	if (binding) {
		args.push("--binding", binding);
	}
	const res = spawnSync(process.execPath, args, {
		encoding: "utf8",
		env,
	});
	const stderr = res.stderr ?? "";
	const stdout = res.stdout ?? "";
	const failLine = `${stderr}${stdout}`
		.split("\n")
		.find((line) => line.startsWith("CHECK_FAIL:"));
	const failName = failLine?.split(":")[1];
	return {
		status: res.status,
		stdout: stdout.trim(),
		stderr: stderr.trim(),
		failName,
		combined: `${stdout}${stderr}`,
	};
}

function loadBindingRecord(bindingPath = DEFAULT_BINDING) {
	return JSON.parse(readFileSync(bindingPath, "utf8"));
}

function tempBinding(mutator) {
	const dir = mkdtempSync(join(tmpdir(), "wsb-binding-"));
	const path = join(dir, "binding.json");
	copyFileSync(DEFAULT_BINDING, path);
	const record = JSON.parse(readFileSync(path, "utf8"));
	mutator(record);
	writeFileSync(path, `${JSON.stringify(record, null, "\t")}\n`);
	return { dir, path };
}

function git(worktree, args) {
	return execFileSync("git", ["-C", worktree, ...args], {
		encoding: "utf8",
	}).trim();
}

function pathExists(p) {
	return existsSync(p);
}

test("positive: allowed product worktree passes with default binding discovery", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const res = runVerifier({ worktree: ACTIVE_DEV });
	assert.equal(res.status, EXIT.OK, res.combined);
	assert.match(res.stdout, /CHECK_OK:workspace_binding/);
});

test("positive: PR #124 feature branch passes workspace identity validation", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(R01_CONTEXT) || !ghAvailable(),
}, () => {
	const head = git(R01_CONTEXT, ["rev-parse", "HEAD"]);
	assert.equal(
		head,
		remoteBranchHead(),
		"local PR #124 branch must match remote",
	);
	const res = runVerifier({ worktree: R01_CONTEXT });
	assert.equal(res.status, EXIT.OK, res.combined);
});

test("execution readiness: feature branch HEAD may differ from product dev while identity passes", {
	skip: !pathExists(R01_CONTEXT),
}, () => {
	const head = git(R01_CONTEXT, ["rev-parse", "HEAD"]);
	assert.equal(head, remoteBranchHead());
	assert.notEqual(head, PRODUCT_DEV);
	const ancestor = spawnSync("git", [
		"-C",
		R01_CONTEXT,
		"merge-base",
		"--is-ancestor",
		PRODUCT_DEV,
		"HEAD",
	]);
	assert.equal(
		ancestor.status,
		0,
		"feature branch should contain product dev ancestry",
	);
});

test("execution readiness: active development root clean and at product dev after fast-forward", {
	skip: !pathExists(ACTIVE_DEV),
}, () => {
	const porcelain = git(ACTIVE_DEV, ["status", "--porcelain"]);
	assert.equal(
		porcelain,
		"",
		"active development root must be clean for execution",
	);
	const head = git(ACTIVE_DEV, ["rev-parse", "HEAD"]);
	assert.equal(
		head,
		PRODUCT_DEV,
		"active development root must match product dev",
	);
});

test("negative: WORKTREE_NOT_A_REPOSITORY for non-git directory", () => {
	const dir = mkdtempSync(join(tmpdir(), "wsb-not-git-"));
	const res = runVerifier({
		worktree: dir,
		binding: DEFAULT_BINDING,
	});
	assert.equal(res.status, EXIT.WORKTREE_NOT_A_REPOSITORY);
	assert.equal(res.failName, "WORKTREE_NOT_A_REPOSITORY");
});

test("negative: DISALLOWED_FOR_PRODUCT_DEVELOPMENT before lineage on legacy canonical", {
	skip:
		!pathExists(LEGACY_CANONICAL) ||
		!pathExists(DEFAULT_BINDING) ||
		!ghAvailable(),
}, () => {
	const res = runVerifier({ worktree: LEGACY_CANONICAL });
	assert.equal(res.status, EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT);
	assert.equal(res.failName, "DISALLOWED_FOR_PRODUCT_DEVELOPMENT");
});

test("negative: WORKTREE_PATH_NOT_ALLOWED outside allowed roots", {
	skip: !pathExists(DEFAULT_BINDING),
}, () => {
	const dir = mkdtempSync(join(tmpdir(), "wsb-outside-roots-"));
	execFileSync("git", ["init"], { cwd: dir });
	execFileSync(
		"git",
		["remote", "add", "origin", "https://github.com/Skyline-Gazer/Suntory.git"],
		{ cwd: dir },
	);
	execFileSync("git", ["commit", "--allow-empty", "-m", "wsb-test"], {
		cwd: dir,
	});
	const res = runVerifier({ worktree: dir });
	assert.equal(res.status, EXIT.WORKTREE_PATH_NOT_ALLOWED);
	assert.equal(res.failName, "WORKTREE_PATH_NOT_ALLOWED");
	rmSync(dir, { recursive: true, force: true });
});

test("negative: WORKTREE_LINEAGE_UNRELATED for unrelated omp research tree", {
	skip:
		!pathExists(OMP_UNRELATED) ||
		!pathExists(DEFAULT_BINDING) ||
		!ghAvailable(),
}, () => {
	const res = runVerifier({ worktree: OMP_UNRELATED });
	assert.equal(res.status, EXIT.WORKTREE_LINEAGE_UNRELATED);
	assert.equal(res.failName, "WORKTREE_LINEAGE_UNRELATED");
});

test("negative: REPOSITORY_IDENTITY_MISMATCH on wrong fetch URL", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.repository.remotes.fetch =
			"https://github.com/Skyline-Gazer/Nonexistent-Repo.git";
		record.repository.remotes.push = record.repository.remotes.fetch;
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.REPOSITORY_IDENTITY_MISMATCH);
		assert.equal(res.failName, "REPOSITORY_IDENTITY_MISMATCH");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: REPOSITORY_NUMERIC_ID_MISMATCH", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.repository.numeric_id = 1;
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.REPOSITORY_NUMERIC_ID_MISMATCH);
		assert.equal(res.failName, "REPOSITORY_NUMERIC_ID_MISMATCH");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: PRODUCT_DEV_SHA_DRIFT", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.product_baseline.commit_sha = PRODUCT_DEV.replace(/a/g, "b");
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.PRODUCT_DEV_SHA_DRIFT);
		assert.equal(res.failName, "PRODUCT_DEV_SHA_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: PRODUCT_DEV_TREE_DRIFT (commit unchanged, tree tampered)", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const record = loadBindingRecord();
	const { path, dir } = tempBinding((r) => {
		r.product_baseline.commit_sha = record.product_baseline.commit_sha;
		r.product_baseline.tree_sha = "0".repeat(40);
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.PRODUCT_DEV_TREE_DRIFT);
		assert.equal(res.failName, "PRODUCT_DEV_TREE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: MAIN_TREE_DRIFT", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.other_remote_branches.main.tree_sha = "0".repeat(40);
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.MAIN_TREE_DRIFT);
		assert.equal(res.failName, "MAIN_TREE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: AUDIT_REA_2026_12_TREE_DRIFT", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.other_remote_branches["audit/rea-2026-12"].tree_sha = "0".repeat(40);
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.AUDIT_REA_2026_12_TREE_DRIFT);
		assert.equal(res.failName, "AUDIT_REA_2026_12_TREE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: AUDIT_AND_ANALYSIS_TREE_DRIFT", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const { path, dir } = tempBinding((record) => {
		record.other_remote_branches["audit-and-analysis"].tree_sha = "0".repeat(
			40,
		);
	});
	try {
		const res = runVerifier({ binding: path, worktree: ACTIVE_DEV });
		assert.equal(res.status, EXIT.AUDIT_AND_ANALYSIS_TREE_DRIFT);
		assert.equal(res.failName, "AUDIT_AND_ANALYSIS_TREE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("negative: BINDING_RECORD_MISSING", {
	skip: !pathExists(ACTIVE_DEV),
}, () => {
	const missing = join(tmpdir(), `wsb-missing-${Date.now()}.json`);
	const res = runVerifier({ binding: missing, worktree: ACTIVE_DEV });
	assert.equal(res.status, EXIT.BINDING_RECORD_MISSING);
	assert.equal(res.failName, "BINDING_RECORD_MISSING");
});

test("discovery: clean env resolves default binding without SUNTORY_* overrides", {
	skip:
		!pathExists(DEFAULT_BINDING) || !pathExists(ACTIVE_DEV) || !ghAvailable(),
}, () => {
	const res = runVerifier({
		worktree: ACTIVE_DEV,
		env: {
			PATH: process.env.PATH,
			HOME: homedir(),
			USER: process.env.USER ?? "ian",
		},
	});
	assert.equal(res.status, EXIT.OK, res.combined);
	assert.match(res.stdout, new RegExp(DEFAULT_BINDING.replaceAll("/", "\\/")));
});
