// WP-R01 Delta §4.D — regression controls for verify-workspace-binding.mjs
// Test names include the §4.D case they cover.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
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
	GIT_COMMON_DIRECTORY_MISMATCH: 23,
	REPOSITORY_PUSH_REMOTE_MISMATCH: 24,
	WP_EXECUTION_READINESS_DIRTY: 25,
	WP_EXECUTION_READINESS_UNPUSHED: 26,
	WP_EXECUTION_BASELINE_HEAD_DRIFT: 27,
	WP_EXECUTION_BASELINE_TREE_DRIFT: 28,
	WP_EXECUTION_BASELINE_REMOTE_DRIFT: 29,
};

function defaultBindingPath() {
	return resolve(
		homedir(),
		"workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json",
	);
}

function loadRecord(bindingPath = defaultBindingPath()) {
	return JSON.parse(readFileSync(bindingPath, "utf8"));
}

/** Host-specific paths derived only from the binding record (no literals). */
function hostLayout(bindingPath = defaultBindingPath()) {
	if (!existsSync(bindingPath)) {
		return null;
	}
	const record = loadRecord(bindingPath);
	const dis0 = record.disallowed_for_product_development?.[0];
	const legacyCanonical =
		typeof dis0 === "object" && dis0?.path != null ? dis0.path : dis0;
	return {
		bindingPath,
		record,
		activeDev: record.active_development_root,
		r01Context: record.local_states?.wp_r01_executor_worktree?.path,
		legacyCanonical,
		ompUnrelated: join(homedir(), ".omp", "wt", "research-r02-Suntory"),
		productDev: record.product_baseline.commit_sha,
		fetchUrl: record.repository.remotes.fetch,
		pr124Ref: "refs/heads/docs/workspace-binding-agents-r01",
	};
}

function ghAvailable() {
	try {
		execFileSync("gh", ["auth", "status"], { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

function runVerifier({ binding, worktree, env = process.env, extraArgs = [] }) {
	const args = [verifier, "--worktree", worktree, ...extraArgs];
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

function git(worktree, args) {
	return execFileSync("git", ["-C", worktree, ...args], {
		encoding: "utf8",
	}).trim();
}

function remoteBranchHead(fetchUrl, ref) {
	const out = execFileSync("git", ["ls-remote", fetchUrl, ref], {
		encoding: "utf8",
	}).trim();
	return out.split(/\s+/)[0];
}

/** Copied bindings only: align product dev pins with live remote (record file unchanged). */
function liveProductBaseline(fetchUrl, template = loadRecord()) {
	const commit_sha = remoteBranchHead(fetchUrl, "refs/heads/dev");
	const tree_sha = execFileSync(
		"gh",
		[
			"api",
			`repos/${template.repository.owner}/${template.repository.name}/git/commits/${commit_sha}`,
			"--jq",
			".tree.sha",
		],
		{ encoding: "utf8" },
	).trim();
	return { commit_sha, tree_sha };
}

function writeBinding(path, record) {
	writeFileSync(path, `${JSON.stringify(record, null, "\t")}\n`);
}

function copyBinding(mutator, { pinLiveProductBaseline = true } = {}) {
	const bindingPath = defaultBindingPath();
	const dir = mkdtempSync(join(tmpdir(), "wsb-binding-"));
	const path = join(dir, "binding.json");
	const record = loadRecord(bindingPath);
	if (pinLiveProductBaseline && ghAvailable()) {
		Object.assign(
			record.product_baseline,
			liveProductBaseline(record.repository.remotes.fetch, record),
		);
	}
	mutator(record);
	writeBinding(path, record);
	return { dir, path, record };
}

/** Host integration controls: copied record with live dev pins (on-disk record unchanged). */
function hostFixtureBinding(mutator = () => {}) {
	return copyBinding(mutator, { pinLiveProductBaseline: true });
}

function initRepoWithOrigin(repoDir, { fetch, push }) {
	execFileSync("git", ["init"], { cwd: repoDir });
	execFileSync("git", ["remote", "add", "origin", fetch], { cwd: repoDir });
	if (push && push !== fetch) {
		execFileSync("git", ["remote", "set-url", "--push", "origin", push], {
			cwd: repoDir,
		});
	}
	execFileSync("git", ["commit", "--allow-empty", "-m", "wsb-init"], {
		cwd: repoDir,
	});
	return resolveGitCommon(repoDir);
}

function resolveGitCommon(repoDir) {
	let common = git(repoDir, ["rev-parse", "--git-common-dir"]);
	if (!common.startsWith("/")) {
		common = resolve(repoDir, common);
	}
	return common;
}

function synthBindingRoot(root, recordOverrides) {
	const bindingPath = defaultBindingPath();
	const record = loadRecord(bindingPath);
	record.allowed_worktree_roots = [root];
	record.lineage_exempt_roots = [root];
	record.disallowed_for_product_development = [];
	const dir = mkdtempSync(join(tmpdir(), "wsb-synth-"));
	const path = join(dir, "binding.json");
	Object.assign(record, recordOverrides);
	if (
		ghAvailable() &&
		recordOverrides.product_baseline === undefined
	) {
		Object.assign(
			record.product_baseline,
			liveProductBaseline(record.repository.remotes.fetch, record),
		);
	}
	writeBinding(path, record);
	return { dir, path, record };
}

const layout = hostLayout();
const bindingOk = layout != null;
const ghOk = ghAvailable();

test("§4.D correct repository/workspace: product worktree passes identity", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	const { path, dir } = hostFixtureBinding();
	try {
		const res = runVerifier({ binding: path, worktree: layout.activeDev });
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:workspace_identity/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("§4.D correct repository/workspace: PR #124 feature branch passes identity", {
	skip: !bindingOk || !layout.r01Context || !ghOk,
}, () => {
	const head = git(layout.r01Context, ["rev-parse", "HEAD"]);
	assert.equal(head, remoteBranchHead(layout.fetchUrl, layout.pr124Ref));
	const { path, dir } = hostFixtureBinding();
	try {
		const res = runVerifier({ binding: path, worktree: layout.r01Context });
		assert.equal(res.status, EXIT.OK, res.combined);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("§4.D legal feature branch: HEAD may differ from product dev with shared ancestry", {
	skip: !bindingOk || !layout.r01Context || !ghOk,
}, () => {
	const liveDev = remoteBranchHead(layout.fetchUrl, "refs/heads/dev");
	const head = git(layout.r01Context, ["rev-parse", "HEAD"]);
	assert.notEqual(head, liveDev);
	const anc = spawnSync("git", [
		"-C",
		layout.r01Context,
		"merge-base",
		"--is-ancestor",
		liveDev,
		"HEAD",
	]);
	assert.equal(anc.status, 0);
});

test("§4.D execution-ready active dev: clean tree at product dev", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	const { path, dir } = hostFixtureBinding();
	try {
		const res = runVerifier({
			binding: path,
			worktree: layout.activeDev,
			extraArgs: ["--execution-ready"],
		});
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:execution_readiness/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("§4.D wrong path / not a repository: non-git directory", () => {
	const isolate = mkdtempSync(join(tmpdir(), "wsb-isolate-"));
	const notGit = join(isolate, "empty");
	mkdirSync(notGit, { recursive: true });
	const res = runVerifier({
		worktree: notGit,
		binding: bindingOk ? layout.bindingPath : defaultBindingPath(),
		env: { ...process.env, TMPDIR: isolate },
	});
	assert.equal(res.status, EXIT.WORKTREE_NOT_A_REPOSITORY);
	assert.equal(res.failName, "WORKTREE_NOT_A_REPOSITORY");
	rmSync(isolate, { recursive: true, force: true });
});

test("§4.D wrong real path: symlink cannot smuggle disallowed root", {
	skip: !bindingOk || !layout.legacyCanonical || !ghOk,
}, () => {
	const isolate = mkdtempSync(join(tmpdir(), "wsb-symlink-"));
	const link = join(isolate, "legacy-link");
	try {
		symlinkSync(layout.legacyCanonical, link);
	} catch {
		return;
	}
	const { path, dir } = copyBinding(() => {});
	try {
		const res = runVerifier({ binding: path, worktree: link });
		assert.equal(res.status, EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT);
		assert.equal(res.failName, "DISALLOWED_FOR_PRODUCT_DEVELOPMENT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(isolate, { recursive: true, force: true });
	}
});

test("§4.D wrong repository: DISALLOWED legacy canonical (identity)", {
	skip: !bindingOk || !layout.legacyCanonical || !ghOk,
}, () => {
	const res = runVerifier({ worktree: layout.legacyCanonical });
	assert.equal(res.status, EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT);
});

test("§4.D wrong repository/workspace: path outside allowed roots", {
	skip: !bindingOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-outside-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch =
		layout?.fetchUrl ?? "https://github.com/Skyline-Gazer/Suntory.git";
	initRepoWithOrigin(repoDir, { fetch, push: fetch });
	const { path, dir } = copyBinding((r) => {
		r.allowed_worktree_roots = [join(root, "allowed-only")];
	});
	try {
		const res = runVerifier({ binding: path, worktree: repoDir });
		assert.equal(res.status, EXIT.WORKTREE_PATH_NOT_ALLOWED);
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D wrong repository: unrelated lineage", {
	skip: !bindingOk || !existsSync(layout?.ompUnrelated) || !ghOk,
}, () => {
	const { path, dir } = hostFixtureBinding();
	try {
		const res = runVerifier({ binding: path, worktree: layout.ompUnrelated });
		assert.equal(res.status, EXIT.WORKTREE_LINEAGE_UNRELATED);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("§4.D wrong fetch remote: REPOSITORY_IDENTITY_MISMATCH", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	const { path, dir } = copyBinding((r) => {
		r.repository.remotes.fetch =
			"https://github.com/Skyline-Gazer/Nonexistent-Repo.git";
	});
	try {
		const res = runVerifier({ binding: path, worktree: layout.activeDev });
		assert.equal(res.status, EXIT.REPOSITORY_IDENTITY_MISMATCH);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("§4.D wrong git common directory: GIT_COMMON_DIRECTORY_MISMATCH", {
	skip: !bindingOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-gitcmn-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	const common = initRepoWithOrigin(repoDir, { fetch, push: fetch });
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: join(root, "wrong-common"),
	});
	mkdirSync(join(root, "wrong-common"), { recursive: true });
	try {
		const res = runVerifier({ binding: path, worktree: repoDir });
		assert.equal(res.status, EXIT.GIT_COMMON_DIRECTORY_MISMATCH);
		assert.equal(res.failName, "GIT_COMMON_DIRECTORY_MISMATCH");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
	void common;
});

test("§4.D wrong push remote: REPOSITORY_PUSH_REMOTE_MISMATCH", {
	skip: !bindingOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-push-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	const push = "https://github.com/Skyline-Gazer/Other-Push.git";
	const common = initRepoWithOrigin(repoDir, { fetch, push });
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
		repository: {
			...loadRecord().repository,
			remotes: { fetch, push: fetch },
		},
	});
	try {
		const res = runVerifier({ binding: path, worktree: repoDir });
		assert.equal(res.status, EXIT.REPOSITORY_PUSH_REMOTE_MISMATCH);
		assert.equal(res.failName, "REPOSITORY_PUSH_REMOTE_MISMATCH");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D wrong numeric id / SHA / tree drift controls", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	for (const [mutator, code, name] of [
		[
			(r) => {
				r.repository.numeric_id = 1;
			},
			EXIT.REPOSITORY_NUMERIC_ID_MISMATCH,
			"REPOSITORY_NUMERIC_ID_MISMATCH",
		],
		[
			(r) => {
				r.product_baseline.commit_sha = "0".repeat(40);
			},
			EXIT.PRODUCT_DEV_SHA_DRIFT,
			"PRODUCT_DEV_SHA_DRIFT",
		],
		[
			(r) => {
				r.product_baseline.tree_sha = "0".repeat(40);
			},
			EXIT.PRODUCT_DEV_TREE_DRIFT,
			"PRODUCT_DEV_TREE_DRIFT",
		],
	]) {
		const { path, dir } = copyBinding(mutator);
		try {
			const res = runVerifier({ binding: path, worktree: layout.activeDev });
			assert.equal(res.status, code, name);
			assert.equal(res.failName, name);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}
});

test("§4.D dirty workspace: readiness failure not identity failure", {
	skip: !bindingOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-dirty-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	const common = initRepoWithOrigin(repoDir, { fetch, push: fetch });
	writeFileSync(join(repoDir, "dirty-marker.txt"), "x\n");
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
	});
	try {
		const id = runVerifier({ binding: path, worktree: repoDir });
		assert.equal(id.status, EXIT.OK, id.combined);
		const ready = runVerifier({
			binding: path,
			worktree: repoDir,
			extraArgs: ["--execution-ready"],
		});
		assert.equal(ready.status, EXIT.WP_EXECUTION_READINESS_DIRTY);
		assert.equal(ready.failName, "WP_EXECUTION_READINESS_DIRTY");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D clean worktree with unpushed commit: WP_EXECUTION_READINESS_UNPUSHED", {
	skip: !bindingOk || !ghOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-unpushed-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	const common = initRepoWithOrigin(repoDir, { fetch, push: fetch });
	const pushedSha = git(repoDir, ["rev-parse", "HEAD"]);
	execFileSync("git", ["update-ref", `refs/remotes/origin/dev`, pushedSha], {
		cwd: repoDir,
	});
	execFileSync("git", ["branch", "-M", "dev"], { cwd: repoDir });
	execFileSync("git", ["branch", "--set-upstream-to=origin/dev"], {
		cwd: repoDir,
	});
	execFileSync("git", ["commit", "--allow-empty", "-m", "unpushed-tip"], {
		cwd: repoDir,
	});
	const productBaseline = liveProductBaseline(fetch);
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
		product_baseline: productBaseline,
		per_wp_execution_baselines: {
			"WP-UNPUSHED": {
				remote_ref: "refs/heads/dev",
				commit_sha: pushedSha,
				tree_sha: git(repoDir, ["rev-parse", `${pushedSha}^{tree}`]),
			},
		},
	});
	try {
		const res = runVerifier({
			binding: path,
			worktree: repoDir,
			env: { ...process.env, TMPDIR: root },
			extraArgs: ["--execution-ready", "--wp", "WP-UNPUSHED"],
		});
		assert.equal(res.status, EXIT.WP_EXECUTION_READINESS_UNPUSHED);
		assert.equal(res.failName, "WP_EXECUTION_READINESS_UNPUSHED");
		assert.match(res.combined, /unpushed_commits=1/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D per-WP baseline tree drift when head and remote match recorded commit", {
	skip: !bindingOk || !ghOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-tree-drift-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	execFileSync("git", ["init"], { cwd: repoDir });
	execFileSync("git", ["remote", "add", "origin", fetch], { cwd: repoDir });
	execFileSync("git", ["fetch", "origin", "refs/heads/dev"], {
		cwd: repoDir,
		stdio: "ignore",
	});
	const devSha = remoteBranchHead(fetch, "refs/heads/dev");
	execFileSync("git", ["fetch", "origin", devSha], {
		cwd: repoDir,
		stdio: "ignore",
	});
	execFileSync("git", ["checkout", "-B", "dev", devSha], { cwd: repoDir });
	execFileSync("git", ["branch", "--set-upstream-to=origin/dev"], {
		cwd: repoDir,
	});
	const actualTree = git(repoDir, ["rev-parse", "HEAD^{tree}"]);
	const common = resolveGitCommon(repoDir);
	const productBaseline = liveProductBaseline(fetch);
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
		product_baseline: productBaseline,
		per_wp_execution_baselines: {
			"WP-TREE": {
				remote_ref: "refs/heads/dev",
				commit_sha: devSha,
				tree_sha: "0".repeat(40),
			},
		},
	});
	try {
		assert.notEqual(actualTree, "0".repeat(40));
		const res = runVerifier({
			binding: path,
			worktree: repoDir,
			env: { ...process.env, TMPDIR: root },
			extraArgs: ["--execution-ready", "--wp", "WP-TREE"],
		});
		assert.equal(res.status, EXIT.WP_EXECUTION_BASELINE_TREE_DRIFT);
		assert.equal(res.failName, "WP_EXECUTION_BASELINE_TREE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D unpublished local candidate: baseline must match remote ref", {
	skip: !bindingOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-unpub-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	const common = initRepoWithOrigin(repoDir, { fetch, push: fetch });
	execFileSync("git", ["commit", "--allow-empty", "-m", "local-only"], {
		cwd: repoDir,
	});
	const localHead = git(repoDir, ["rev-parse", "HEAD"]);
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
		per_wp_execution_baselines: {
			"TEST-WP": {
				remote_ref: "refs/heads/dev",
				commit_sha: localHead,
				tree_sha: git(repoDir, ["rev-parse", "HEAD^{tree}"]),
			},
		},
	});
	try {
		const res = runVerifier({
			binding: path,
			worktree: repoDir,
			extraArgs: ["--execution-ready", "--wp", "TEST-WP"],
		});
		assert.equal(res.status, EXIT.WP_EXECUTION_BASELINE_REMOTE_DRIFT);
		assert.equal(res.failName, "WP_EXECUTION_BASELINE_REMOTE_DRIFT");
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D correct per-WP baseline: execution-ready passes when head matches remote", {
	skip: !bindingOk || !ghOk,
}, () => {
	const root = mkdtempSync(join(tmpdir(), "wsb-wp-ok-"));
	const repoDir = join(root, "repo");
	mkdirSync(repoDir, { recursive: true });
	const fetch = layout.fetchUrl;
	execFileSync("git", ["init"], { cwd: repoDir });
	execFileSync("git", ["remote", "add", "origin", fetch], { cwd: repoDir });
	execFileSync("git", ["fetch", "origin", "refs/heads/dev"], {
		cwd: repoDir,
		stdio: "ignore",
	});
	const devSha = remoteBranchHead(fetch, "refs/heads/dev");
	execFileSync("git", ["fetch", "origin", devSha], {
		cwd: repoDir,
		stdio: "ignore",
	});
	execFileSync("git", ["checkout", "-B", "dev", devSha], { cwd: repoDir });
	execFileSync("git", ["branch", "--set-upstream-to=origin/dev"], {
		cwd: repoDir,
	});
	const tree = git(repoDir, ["rev-parse", "HEAD^{tree}"]);
	const common = resolveGitCommon(repoDir);
	const productBaseline = liveProductBaseline(fetch);
	const { path, dir } = synthBindingRoot(root, {
		git_common_directory: common,
		product_baseline: productBaseline,
		per_wp_execution_baselines: {
			"WP-DEV": {
				remote_ref: "refs/heads/dev",
				commit_sha: devSha,
				tree_sha: tree,
			},
		},
	});
	try {
		const res = runVerifier({
			binding: path,
			worktree: repoDir,
			env: { ...process.env, TMPDIR: root },
			extraArgs: ["--execution-ready", "--wp", "WP-DEV"],
		});
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:execution_readiness/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
		rmSync(root, { recursive: true, force: true });
	}
});

test("§4.D missing binding record: BINDING_RECORD_MISSING", {
	skip: !bindingOk || !layout.activeDev,
}, () => {
	const missing = join(tmpdir(), `wsb-missing-${Date.now()}.json`);
	const res = runVerifier({ binding: missing, worktree: layout.activeDev });
	assert.equal(res.status, EXIT.BINDING_RECORD_MISSING);
});

test("§4.D discovery: default binding path without SUNTORY_* overrides", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	const rel =
		layout.record.record_discovery?.default_relative_path_from_home ??
		"workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json";
	const homeRoot = mkdtempSync(join(tmpdir(), "wsb-home-"));
	const discoveredPath = join(homeRoot, rel);
	mkdirSync(dirname(discoveredPath), { recursive: true });
	const realGhConfig = join(homedir(), ".config", "gh");
	if (existsSync(realGhConfig)) {
		mkdirSync(join(homeRoot, ".config"), { recursive: true });
		try {
			symlinkSync(realGhConfig, join(homeRoot, ".config", "gh"));
		} catch {
			// ignore if symlink not permitted
		}
	}
	const { path: fixturePath, dir: fixtureDir } = hostFixtureBinding();
	try {
		copyFileSync(fixturePath, discoveredPath);
		const res = runVerifier({
			worktree: layout.activeDev,
			env: { ...process.env, HOME: homeRoot },
		});
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(
			res.stdout,
			new RegExp(discoveredPath.replaceAll("/", "\\/")),
		);
	} finally {
		rmSync(fixtureDir, { recursive: true, force: true });
		rmSync(homeRoot, { recursive: true, force: true });
	}
});

test("§4.D continuity: on-disk product_baseline drift is observable via verifier", {
	skip: !bindingOk || !layout.activeDev || !ghOk,
}, () => {
	const live = liveProductBaseline(layout.fetchUrl, layout.record);
	const onDiskSha = layout.record.product_baseline.commit_sha;
	const simulateStale = process.env.WSB_TEST_STALE_CONTINUITY_RECORD === "1";
	const { path, dir } = simulateStale
		? copyBinding((r) => {
				r.product_baseline.commit_sha = "0".repeat(40);
			}, { pinLiveProductBaseline: false })
		: copyBinding(() => {}, { pinLiveProductBaseline: false });
	try {
		const res = runVerifier({ binding: path, worktree: layout.activeDev });
		const expectDrift = simulateStale || onDiskSha !== live.commit_sha;
		if (expectDrift) {
			assert.equal(res.status, EXIT.PRODUCT_DEV_SHA_DRIFT);
			assert.equal(res.failName, "PRODUCT_DEV_SHA_DRIFT");
			assert.match(res.combined, /remote_dev=/);
			assert.match(res.combined, /record=/);
			console.log(
				`OBSERVE:continuity_product_baseline remote_dev=${live.commit_sha} record=${simulateStale ? "0".repeat(40) : onDiskSha}`,
			);
		} else {
			assert.equal(res.status, EXIT.OK, res.combined);
			console.log(
				`OBSERVE:continuity_product_baseline remote_dev=${live.commit_sha} record=${onDiskSha} aligned`,
			);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
