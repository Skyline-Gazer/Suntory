// WP-R01 Delta §4.D — regression controls for verify-workspace-binding.mjs.
// Test names include the §4.D case they cover.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const verifier = fileURLToPath(
	new URL("./verify-workspace-binding.mjs", import.meta.url),
);
const bindingRelativePath =
	"workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json";
const hostBinding = join(homedir(), bindingRelativePath);
const devRef = "refs/heads/dev";
const unsetSha = "0".repeat(40);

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
	GIT_COMMON_DIRECTORY_MISMATCH: 23,
	REPOSITORY_PUSH_REMOTE_MISMATCH: 24,
	WP_EXECUTION_READINESS_DIRTY: 25,
	WP_EXECUTION_READINESS_UNPUSHED: 26,
	WP_EXECUTION_BASELINE_TREE_DRIFT: 28,
	WP_EXECUTION_BASELINE_REMOTE_DRIFT: 29,
	WP_EXECUTION_READINESS_STATUS_UNAVAILABLE: 30,
	WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE: 31,
	WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE: 32,
};

function runVerifier({ binding, worktree, env = process.env, extraArgs = [] }) {
	const args = [verifier, "--worktree", worktree, ...extraArgs];
	if (binding) {
		args.push("--binding", binding);
	}
	const res = spawnSync(process.execPath, args, { encoding: "utf8", env });
	assert.ifError(res.error);
	const stdout = res.stdout.trim();
	const combined = `${res.stdout}${res.stderr}`;
	const failName = combined
		.split("\n")
		.find((line) => line.startsWith("CHECK_FAIL:"))
		?.split(":")[1];
	return { status: res.status, stdout, failName, combined };
}

function git(worktree, args) {
	return execFileSync("git", ["-C", worktree, ...args], {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	}).trim();
}

function remoteBranchHead(worktree, fetchUrl, ref) {
	return git(worktree, ["ls-remote", "--exit-code", fetchUrl, ref]).split(
		/\s+/,
	)[0];
}

function commit(repo, message) {
	git(repo, [
		"-c",
		"user.name=Workspace binding test",
		"-c",
		"user.email=wsb-test@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"-c",
		"core.hooksPath=/dev/null",
		"commit",
		"--allow-empty",
		"-m",
		message,
	]);
	return git(repo, ["rev-parse", "HEAD"]);
}

function writeBinding(path, record) {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(record, null, "\t")}\n`);
}

function scratchRoot(t) {
	// Git would discover the enclosing repository in the non-Git directory case.
	assert.notEqual(
		spawnSync("git", ["-C", tmpdir(), "rev-parse", "--git-dir"]).status,
		0,
		"TMPDIR must be outside every Git worktree",
	);
	const root = mkdtempSync(join(tmpdir(), "wsb-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	return root;
}

function githubPrerequisite() {
	if (!existsSync(hostBinding)) {
		return "NOT APPLICABLE: machine-local binding is missing";
	}
	const auth = spawnSync("gh", ["auth", "status"], { stdio: "ignore" });
	if (auth.error?.code === "ENOENT") {
		return "NOT APPLICABLE: GitHub CLI is unavailable";
	}
	if (auth.status !== 0) {
		return "NOT APPLICABLE: GitHub CLI authentication is unavailable";
	}
	return false;
}

const github = { skip: githubPrerequisite() };
let productSnapshot;

const productRemote = github.skip ? null : scratchRoot({ after });
before(() => {
	if (!productRemote) {
		return;
	}
	const record = JSON.parse(readFileSync(hostBinding, "utf8"));
	const remote = productRemote;
	const fetch = record.repository.remotes.fetch;
	const commit_sha = remoteBranchHead(remote, fetch, devRef);
	git(remote, ["init", "--bare"]);
	// Fetch the exact commit and freeze the fixture ref for the rest of the suite.
	git(remote, ["fetch", "--no-tags", fetch, `${commit_sha}:${devRef}`]);
	const tree_sha = git(remote, ["rev-parse", `${commit_sha}^{tree}`]);
	productSnapshot = { record, remote, baseline: { commit_sha, tree_sha } };
	console.log(`Fixture product dev: ${commit_sha}`);
});

function scratchFixture(t, { product = false } = {}) {
	const root = scratchRoot(t);
	const repo = join(root, "repo");
	const binding = join(root, "binding.json");
	const snapshot = product ? productSnapshot : null;
	const remote = snapshot?.remote ?? join(root, "remote.git");
	const record = snapshot ? structuredClone(snapshot.record) : {};
	mkdirSync(repo);
	git(repo, ["init", "-b", "dev"]);
	git(repo, ["remote", "add", "origin", remote]);
	if (snapshot) {
		const sha = snapshot.baseline.commit_sha;
		git(repo, [
			"fetch",
			"--no-tags",
			"origin",
			`${sha}:refs/remotes/origin/dev`,
		]);
		git(repo, ["reset", "--hard", sha]);
		git(repo, ["branch", "--set-upstream-to=origin/dev"]);
		record.product_baseline = { ...snapshot.baseline };
	}
	record.repository = {
		...record.repository,
		remotes: { fetch: remote, push: remote },
	};
	record.allowed_worktree_roots = [root];
	record.lineage_exempt_roots = [];
	record.archive_locations = [];
	record.disallowed_for_product_development = [];
	record.git_common_directory = git(repo, ["rev-parse", "--absolute-git-dir"]);
	record.per_wp_execution_baselines = {};
	return { root, repo, binding, record, remote };
}

function verifyFixture(
	{ binding, repo, record },
	extraArgs = [],
	{ env } = {},
) {
	writeBinding(binding, record);
	return runVerifier({ binding, worktree: repo, extraArgs, env });
}

const GIT_SHIM_SOURCE = `#!/bin/sh
REAL_GIT="\${GIT_SHIM_REAL:-/usr/bin/git}"
inject="\${GIT_INJECT_FAIL:-}"
case "$inject" in
status_porcelain)
	for a in "$@"; do
		[ "$a" = "status" ] && saw_status=1
		[ "$a" = "--porcelain" ] && saw_porcelain=1
	done
	[ -n "$saw_status" ] && [ -n "$saw_porcelain" ] && exit 128
	;;
upstream_abbrev)
	for a in "$@"; do
		case "$a" in
		*abbrev-ref*) saw_abbrev=1 ;;
		*@{u}*) saw_u=1 ;;
		esac
	done
	[ -n "$saw_abbrev" ] && [ -n "$saw_u" ] && exit 128
	;;
ahead_count)
	for a in "$@"; do
		[ "$a" = "rev-list" ] && saw_rev=1
		[ "$a" = "--count" ] && saw_count=1
	done
	[ -n "$saw_rev" ] && [ -n "$saw_count" ] && exit 128
	;;
symbolic_ref)
	for a in "$@"; do
		[ "$a" = "symbolic-ref" ] && saw_sym=1
		[ "$a" = "HEAD" ] && saw_head=1
	done
	[ -n "$saw_sym" ] && [ -n "$saw_head" ] && exit 128
	;;
config_merge)
	for a in "$@"; do
		[ "$a" = "config" ] && saw_config=1
		case "$a" in --get|--get-all) saw_mode=1 ;; esac
		case "$a" in branch.*.merge) saw_merge=1 ;; esac
	done
	[ -n "$saw_config" ] && [ -n "$saw_mode" ] && [ -n "$saw_merge" ] && exit 128
	;;
config_remote)
	for a in "$@"; do
		[ "$a" = "config" ] && saw_config=1
		case "$a" in --get|--get-all) saw_mode=1 ;; esac
		case "$a" in branch.*.remote) saw_remote=1 ;; esac
	done
	[ -n "$saw_config" ] && [ -n "$saw_mode" ] && [ -n "$saw_remote" ] && exit 128
	;;
esac
exec "$REAL_GIT" "$@"
`;

let resolvedHostGit;
function hostGitExecutable() {
	if (process.env.GIT_SHIM_REAL) {
		return process.env.GIT_SHIM_REAL;
	}
	if (!resolvedHostGit) {
		resolvedHostGit = execFileSync("sh", ["-c", "command -v git"], {
			encoding: "utf8",
		}).trim();
		assert.ok(
			resolvedHostGit,
			"git must be on PATH for workspace-binding tests",
		);
	}
	return resolvedHostGit;
}

function installGitShim(root, injectFail) {
	const binDir = join(root, "git-shim-bin");
	mkdirSync(binDir, { recursive: true });
	const shimPath = join(binDir, "git");
	writeFileSync(shimPath, GIT_SHIM_SOURCE, { mode: 0o755 });
	const realGit = hostGitExecutable();
	return {
		...process.env,
		PATH: `${binDir}:${process.env.PATH}`,
		GIT_INJECT_FAIL: injectFail,
		GIT_SHIM_REAL: realGit,
	};
}

function scratchFixtureNoUpstream(t) {
	const fixture = scratchFixture(t, { product: true });
	git(fixture.repo, ["branch", "--unset-upstream"]);
	return fixture;
}

function assertNoExecutionReadiness(res) {
	assert.notEqual(res.status, EXIT.OK, res.combined);
	assert.doesNotMatch(res.stdout, /CHECK_OK:execution_readiness/);
}

function setWpBaseline(fixture, wp, commit_sha, tree_sha) {
	fixture.record.per_wp_execution_baselines[wp] = {
		remote_ref: devRef,
		commit_sha,
		tree_sha,
	};
	return ["--execution-ready", "--wp", wp];
}

test(
	"§4.D correct repository/workspace: product worktree passes identity",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		assert.equal(
			git(fixture.repo, ["rev-parse", "HEAD"]),
			fixture.record.product_baseline.commit_sha,
		);
		const res = verifyFixture(fixture);
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:workspace_identity/);
	},
);

test(
	"§4.D correct repository/workspace: published feature branch passes identity",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { repo, remote } = fixture;
		const branch = "fixture-feature";
		git(repo, ["switch", "--no-track", "-c", branch]);
		const head = commit(repo, "published feature");
		const ref = `refs/heads/${branch}`;
		git(repo, ["push", "origin", `HEAD:${ref}`]);
		assert.equal(head, remoteBranchHead(repo, remote, ref));
		const res = verifyFixture(fixture);
		assert.equal(res.status, EXIT.OK, res.combined);
	},
);

test(
	"§4.D legal feature branch: HEAD may differ from product dev with shared ancestry",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { repo, record } = fixture;
		git(repo, ["switch", "--no-track", "-c", "legal-feature"]);
		const head = commit(repo, "legal feature");
		const devSha = record.product_baseline.commit_sha;
		assert.notEqual(head, devSha);
		const anc = spawnSync("git", [
			"-C",
			repo,
			"merge-base",
			"--is-ancestor",
			devSha,
			"HEAD",
		]);
		assert.equal(anc.status, 0);
		const res = verifyFixture(fixture);
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:workspace_identity/);
	},
);

test(
	"§4.D execution-ready active dev: clean tree at product dev",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const res = verifyFixture(fixture, ["--execution-ready"]);
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:execution_readiness/);
	},
);

test("§4.D wrong path / not a repository: non-git directory", (t) => {
	const root = scratchRoot(t);
	const binding = join(root, "binding.json");
	writeBinding(binding, {});
	const res = runVerifier({ binding, worktree: root });
	assert.equal(res.status, EXIT.WORKTREE_NOT_A_REPOSITORY);
	assert.equal(res.failName, "WORKTREE_NOT_A_REPOSITORY");
});

test("§4.D wrong real path: symlink cannot smuggle disallowed root", (t) => {
	const fixture = scratchFixture(t);
	const link = join(fixture.root, "legacy-link");
	symlinkSync(fixture.repo, link);
	fixture.record.disallowed_for_product_development = [{ path: fixture.repo }];
	const res = verifyFixture({ ...fixture, repo: link });
	assert.equal(res.status, EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT);
	assert.equal(res.failName, "DISALLOWED_FOR_PRODUCT_DEVELOPMENT");
});

test("§4.D wrong repository: DISALLOWED legacy canonical (identity)", (t) => {
	const fixture = scratchFixture(t);
	fixture.record.disallowed_for_product_development = [fixture.repo];
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.DISALLOWED_FOR_PRODUCT_DEVELOPMENT);
});

test("§4.D wrong repository/workspace: path outside allowed roots", (t) => {
	const fixture = scratchFixture(t);
	fixture.record.allowed_worktree_roots = [join(fixture.root, "allowed-only")];
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.WORKTREE_PATH_NOT_ALLOWED);
});

test("§4.D wrong repository: unrelated lineage", github, (t) => {
	const fixture = scratchFixture(t, { product: true });
	git(fixture.repo, ["switch", "--orphan", "unrelated"]);
	commit(fixture.repo, "unrelated lineage");
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.WORKTREE_LINEAGE_UNRELATED);
});

test("§4.D wrong fetch remote: REPOSITORY_IDENTITY_MISMATCH", (t) => {
	const fixture = scratchFixture(t);
	fixture.record.repository.remotes.fetch = join(
		fixture.root,
		"wrong-fetch.git",
	);
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.REPOSITORY_IDENTITY_MISMATCH);
});

test("§4.D wrong git common directory: GIT_COMMON_DIRECTORY_MISMATCH", (t) => {
	const fixture = scratchFixture(t);
	fixture.record.git_common_directory = join(fixture.root, "wrong-common");
	mkdirSync(fixture.record.git_common_directory);
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.GIT_COMMON_DIRECTORY_MISMATCH);
	assert.equal(res.failName, "GIT_COMMON_DIRECTORY_MISMATCH");
});

test("§4.D wrong push remote: REPOSITORY_PUSH_REMOTE_MISMATCH", (t) => {
	const fixture = scratchFixture(t);
	const push = join(fixture.root, "wrong-push.git");
	git(fixture.repo, ["remote", "set-url", "--push", "origin", push]);
	const res = verifyFixture(fixture);
	assert.equal(res.status, EXIT.REPOSITORY_PUSH_REMOTE_MISMATCH);
	assert.equal(res.failName, "REPOSITORY_PUSH_REMOTE_MISMATCH");
});

test("§4.D wrong numeric id / SHA / tree drift controls", github, (t) => {
	const fixture = scratchFixture(t, { product: true });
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
				r.product_baseline.commit_sha = unsetSha;
			},
			EXIT.PRODUCT_DEV_SHA_DRIFT,
			"PRODUCT_DEV_SHA_DRIFT",
		],
		[
			(r) => {
				r.product_baseline.tree_sha = unsetSha;
			},
			EXIT.PRODUCT_DEV_TREE_DRIFT,
			"PRODUCT_DEV_TREE_DRIFT",
		],
	]) {
		const record = structuredClone(fixture.record);
		mutator(record);
		const res = verifyFixture({ ...fixture, record });
		assert.equal(res.status, code, name);
		assert.equal(res.failName, name);
	}
});

test(
	"§4.D dirty workspace: readiness failure not identity failure",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		writeFileSync(join(fixture.repo, "dirty-marker.txt"), "x\n");
		const id = verifyFixture(fixture);
		assert.equal(id.status, EXIT.OK, id.combined);
		const ready = verifyFixture(fixture, ["--execution-ready"]);
		assert.equal(ready.status, EXIT.WP_EXECUTION_READINESS_DIRTY);
		assert.equal(ready.failName, "WP_EXECUTION_READINESS_DIRTY");
	},
);

test(
	"§4.D clean worktree with unpushed commit: WP_EXECUTION_READINESS_UNPUSHED",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { commit_sha, tree_sha } = fixture.record.product_baseline;
		commit(fixture.repo, "unpushed-tip");
		const args = setWpBaseline(fixture, "WP-UNPUSHED", commit_sha, tree_sha);
		const res = verifyFixture(fixture, args);
		assert.equal(res.status, EXIT.WP_EXECUTION_READINESS_UNPUSHED);
		assert.equal(res.failName, "WP_EXECUTION_READINESS_UNPUSHED");
		assert.match(res.combined, /unpushed_commits=1/);
	},
);

test(
	"§4.D per-WP baseline tree drift when head and remote match recorded commit",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const actualTree = git(fixture.repo, ["rev-parse", "HEAD^{tree}"]);
		const args = setWpBaseline(
			fixture,
			"WP-TREE",
			fixture.record.product_baseline.commit_sha,
			unsetSha,
		);
		assert.notEqual(actualTree, "0".repeat(40));
		const res = verifyFixture(fixture, args);
		assert.equal(res.status, EXIT.WP_EXECUTION_BASELINE_TREE_DRIFT);
		assert.equal(res.failName, "WP_EXECUTION_BASELINE_TREE_DRIFT");
	},
);

test(
	"§4.D unpublished local candidate: baseline must match remote ref",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { repo } = fixture;
		git(repo, ["switch", "--no-track", "-c", "unpublished"]);
		const localHead = commit(repo, "local-only");
		const args = setWpBaseline(
			fixture,
			"TEST-WP",
			localHead,
			git(repo, ["rev-parse", "HEAD^{tree}"]),
		);
		const res = verifyFixture(fixture, args);
		assert.equal(res.status, EXIT.WP_EXECUTION_BASELINE_REMOTE_DRIFT);
		assert.equal(res.failName, "WP_EXECUTION_BASELINE_REMOTE_DRIFT");
	},
);

test(
	"§4.D correct per-WP baseline: execution-ready passes when head matches remote",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { commit_sha, tree_sha } = fixture.record.product_baseline;
		const args = setWpBaseline(fixture, "WP-DEV", commit_sha, tree_sha);
		const res = verifyFixture(fixture, args);
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, /CHECK_OK:execution_readiness/);
	},
);

test("§4.D missing binding record: BINDING_RECORD_MISSING", (t) => {
	const { binding, repo } = scratchFixture(t);
	const res = runVerifier({ binding, worktree: repo });
	assert.equal(res.status, EXIT.BINDING_RECORD_MISSING);
});

test(
	"§4.D discovery: default binding path without SUNTORY_* overrides",
	github,
	(t) => {
		const { root, record, repo } = scratchFixture(t, { product: true });
		const home = join(root, "home");
		const discoveredPath = join(home, bindingRelativePath);
		writeBinding(discoveredPath, record);
		const env = {
			...process.env,
			HOME: home,
			GH_CONFIG_DIR:
				process.env.GH_CONFIG_DIR ??
				join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "gh"),
		};
		delete env.SUNTORY_WORKSPACE_BINDING;
		delete env.SUNTORY_CONTINUITY_ROOT;
		const res = runVerifier({ worktree: repo, env });
		assert.equal(res.status, EXIT.OK, res.combined);
		assert.match(res.stdout, new RegExp(discoveredPath.replaceAll("/", "\\/")));
	},
);

test(
	"§4.D continuity: on-disk product_baseline drift is observable via verifier",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { product_baseline } = fixture.record;
		const aligned = verifyFixture(fixture);
		assert.equal(aligned.status, EXIT.OK, aligned.combined);

		// Change only the on-disk fixture record and leave the loaded host record untouched.
		const record = structuredClone(fixture.record);
		record.product_baseline.commit_sha = unsetSha;
		const res = verifyFixture({ ...fixture, record });
		assert.equal(res.status, EXIT.PRODUCT_DEV_SHA_DRIFT);
		assert.equal(res.failName, "PRODUCT_DEV_SHA_DRIFT");
		assert.ok(
			res.combined.includes(`remote_dev=${product_baseline.commit_sha}`),
		);
		assert.ok(res.combined.includes(`record=${unsetSha}`));
	},
);

test(
	"§4.F-01 failed status --porcelain with dirty worktree must not claim readiness",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		writeFileSync(join(fixture.repo, "dirty-marker.txt"), "x\n");
		const env = installGitShim(fixture.root, "status_porcelain");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_STATUS_UNAVAILABLE,
			res.combined,
		);
		assert.equal(
			res.failName,
			"WP_EXECUTION_READINESS_STATUS_UNAVAILABLE",
			res.combined,
		);
	},
);

test(
	"§4.F-01 failed status --porcelain with clean worktree must not claim readiness",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const env = installGitShim(fixture.root, "status_porcelain");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_STATUS_UNAVAILABLE,
			res.combined,
		);
	},
);

test(
	"§4.F-01 failed rev-list ahead-count with unpushed commit must not claim readiness",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		commit(fixture.repo, "unpushed-local");
		const env = installGitShim(fixture.root, "ahead_count");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE,
			res.combined,
		);
		assert.equal(
			res.failName,
			"WP_EXECUTION_READINESS_UNPUSHED_UNAVAILABLE",
			res.combined,
		);
	},
);

test(
	"§4.F-01 failed upstream resolution with configured upstream and unpushed commit",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		commit(fixture.repo, "unpushed-local");
		const env = installGitShim(fixture.root, "upstream_abbrev");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			res.combined,
		);
	},
);

test(
	"§4.F-01 branch with same-named tag still detects unpushed commits",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { repo } = fixture;
		const branch = "release-collision";
		git(repo, ["switch", "-c", branch]);
		git(repo, ["branch", "--set-upstream-to=origin/dev"]);
		commit(repo, "unpushed with ambiguous abbrev-ref");
		git(repo, ["tag", branch]);
		const abbrev = git(repo, ["rev-parse", "--abbrev-ref", "HEAD"]);
		assert.match(abbrev, /^heads\//);
		const res = verifyFixture(fixture, ["--execution-ready"]);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UNPUSHED,
			res.combined,
		);
		assert.equal(res.failName, "WP_EXECUTION_READINESS_UNPUSHED");
		assert.doesNotMatch(res.stdout, /CHECK_OK:execution_readiness/);
	},
);

test(
	"§4.F-01 failed symbolic-ref HEAD must not claim readiness when tracking configured",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const env = installGitShim(fixture.root, "symbolic_ref");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			res.combined,
		);
	},
);

test(
	"§4.F-01 failed branch.merge config read must not claim readiness",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const env = installGitShim(fixture.root, "config_merge");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			res.combined,
		);
	},
);

test(
	"§4.F-01 multi-valued merge with trailing empty entry still detects unpushed",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const { repo } = fixture;
		const branch = git(repo, ["symbolic-ref", "--short", "HEAD"]);
		commit(repo, "unpushed with multi-valued merge");
		const mergeKey = `branch.${branch}.merge`;
		git(repo, ["config", "--add", mergeKey, ""]);
		const lastGet = spawnSync(
			"git",
			["-C", repo, "config", "--get", mergeKey],
			{
				encoding: "utf8",
			},
		);
		assert.equal(lastGet.status, 0);
		assert.equal(lastGet.stdout.trim(), "");
		const getAll = git(repo, ["config", "--get-all", mergeKey]).split("\n");
		assert.ok(getAll.some((line) => line.trim().length > 0));
		const res = verifyFixture(fixture, ["--execution-ready"]);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UNPUSHED,
			res.combined,
		);
		assert.equal(res.failName, "WP_EXECUTION_READINESS_UNPUSHED");
		assert.doesNotMatch(res.stdout, /CHECK_OK:execution_readiness/);
	},
);

test(
	"§4.F-01 failed branch.remote config read must not claim readiness",
	github,
	(t) => {
		const fixture = scratchFixture(t, { product: true });
		const env = installGitShim(fixture.root, "config_remote");
		const res = verifyFixture(fixture, ["--execution-ready"], { env });
		assertNoExecutionReadiness(res);
		assert.equal(
			res.status,
			EXIT.WP_EXECUTION_READINESS_UPSTREAM_UNAVAILABLE,
			res.combined,
		);
	},
);

test(
	"§4.F-01 absent upstream: identity and generic execution-ready still permitted on clean tree",
	github,
	(t) => {
		const fixture = scratchFixtureNoUpstream(t);
		const id = verifyFixture(fixture);
		assert.equal(id.status, EXIT.OK, id.combined);
		assert.match(id.stdout, /CHECK_OK:workspace_identity/);
		const ready = verifyFixture(fixture, ["--execution-ready"]);
		assert.equal(ready.status, EXIT.OK, ready.combined);
		assert.match(ready.stdout, /CHECK_OK:execution_readiness/);
	},
);

test(
	"§4.F-01 positive controls: working git status and unpushed detection",
	github,
	(t) => {
		const cleanFixture = scratchFixture(t, { product: true });
		const cleanReady = verifyFixture(cleanFixture, ["--execution-ready"]);
		assert.equal(cleanReady.status, EXIT.OK, cleanReady.combined);
		assert.match(cleanReady.stdout, /CHECK_OK:execution_readiness/);

		const dirtyFixture = scratchFixture(t, { product: true });
		writeFileSync(join(dirtyFixture.repo, "dirty-marker.txt"), "x\n");
		const dirtyReady = verifyFixture(dirtyFixture, ["--execution-ready"]);
		assert.equal(dirtyReady.status, EXIT.WP_EXECUTION_READINESS_DIRTY);
		assert.equal(dirtyReady.failName, "WP_EXECUTION_READINESS_DIRTY");

		const unpushedFixture = scratchFixture(t, { product: true });
		commit(unpushedFixture.repo, "unpushed-tip");
		const unpushedReady = verifyFixture(unpushedFixture, ["--execution-ready"]);
		assert.equal(unpushedReady.status, EXIT.WP_EXECUTION_READINESS_UNPUSHED);
		assert.equal(unpushedReady.failName, "WP_EXECUTION_READINESS_UNPUSHED");
	},
);
