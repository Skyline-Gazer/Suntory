import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
	changedRecordsForRanges,
	parentEdges,
	rangesForPush,
} from "./lib/ci-git-union.mjs";
import {
	REQUIRED_CONTEXTS,
	validateProducerReport,
} from "./lib/ci-producers.mjs";
import {
	classifyEntries,
	classifyRecords,
	resolveScopeFromGit,
} from "./lib/ci-scope.mjs";

function runGitBuffer(cwd, args, env = process.env) {
	const gitEnv = {
		...env,
		GIT_AUTHOR_NAME: "t",
		GIT_AUTHOR_EMAIL: "t@test",
		GIT_COMMITTER_NAME: "t",
		GIT_COMMITTER_EMAIL: "t@test",
	};
	try {
		return execFileSync("git", ["-C", cwd, ...args], {
			env: gitEnv,
			stdio: ["ignore", "pipe", "pipe"],
		});
	} catch (err) {
		if (err?.code === "EPERM" && err.status === 0 && err.stdout != null) {
			return Buffer.isBuffer(err.stdout)
				? err.stdout
				: Buffer.from(String(err.stdout), "utf8");
		}
		throw err;
	}
}

function git(cwd, args, env = process.env) {
	return runGitBuffer(cwd, args, env).toString("utf8").trim();
}

function parseNameStatusZ(buf) {
	const entries = [];
	const parts = buf.toString("utf8").split("\0");
	for (let i = 0; i < parts.length; ) {
		const status = parts[i++];
		if (!status) break;
		if (status.startsWith("R") || status.startsWith("C")) {
			const from = parts[i++];
			const to = parts[i++];
			if (from && to) entries.push({ status, path: `${from}->${to}` });
			continue;
		}
		const path = parts[i++];
		if (path) entries.push({ status, path });
	}
	return entries;
}

/** Local copy: lib uses execFileSync without EPERM-after-success handling. */
function unionChangedEntries(cwd, ranges) {
	const byPath = new Map();
	for (const range of ranges) {
		if (!range) continue;
		const buf = runGitBuffer(cwd, [
			"diff",
			"--name-status",
			"-z",
			"--no-renames",
			range,
		]);
		for (const entry of parseNameStatusZ(buf)) {
			const prior = byPath.get(entry.path);
			if (!prior || prior.status === "D") {
				byPath.set(entry.path, entry);
			}
		}
	}
	return [...byPath.values()];
}

function initRepo(t) {
	const root = mkdtempSync(join(tmpdir(), "ci-route-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	git(root, ["init", "-b", "dev"]);
	git(root, ["config", "user.email", "t@test"]);
	git(root, ["config", "user.name", "t"]);
	writeFileSync(join(root, "README.md"), "base\n");
	git(root, ["add", "."]);
	git(root, ["commit", "-m", "base"]);
	const base = git(root, ["rev-parse", "HEAD"]);
	return { root, base };
}

test("Git union retains obligations from parent-edge comparisons", (t) => {
	const { root, base } = initRepo(t);
	mkdirSync(join(root, "docs"), { recursive: true });
	mkdirSync(join(root, "docs"), { recursive: true });
	writeFileSync(join(root, "docs/a.md"), "a\n");
	git(root, ["add", "docs/a.md"]);
	git(root, ["commit", "-m", "docs on branch"]);
	const branchTip = git(root, ["rev-parse", "HEAD"]);
	git(root, ["checkout", base]);
	writeFileSync(join(root, "package.json"), '{"name":"x"}\n');
	git(root, ["add", "package.json"]);
	git(root, ["commit", "-m", "package on dev"]);
	const devTip = git(root, ["rev-parse", "HEAD"]);
	git(root, ["merge", "--no-ff", branchTip, "-m", "merge"]);
	const merge = git(root, ["rev-parse", "HEAD"]);
	const entries = unionChangedEntries(root, [
		`${base}..${merge}`,
		`${devTip}..${merge}`,
	]);
	assert.ok(entries.some((e) => e.path === "package.json"));
	assert.ok(entries.some((e) => e.path === "docs/a.md"));
});

test("unknown target blocks classification", (t) => {
	const { root, base } = initRepo(t);
	git(root, ["checkout", base]);
	assert.throws(
		() =>
			resolveScopeFromGit(root, {
				eventName: "pull_request",
				baseSha: base,
				headSha: `${"f".repeat(39)}0`,
				mergeSha: `${"f".repeat(39)}0`,
			}),
		/target mismatch/,
	);
});

test("parentEdges skips unreachable merge commit (PR-tested SHA not fetched)", (t) => {
	const { root } = initRepo(t);
	const ghost = "9c91b24b8ef0a3249a0c04eb10c732e7ef8761ce";
	assert.deepEqual(parentEdges(root, ghost), []);
});

test("resolveScopeFromGit tolerates payload merge SHA when HEAD matches head", (t) => {
	const { root, base } = initRepo(t);
	mkdirSync(join(root, "docs"), { recursive: true });
	writeFileSync(join(root, "docs/pr.md"), "doc\n");
	git(root, ["add", "docs/pr.md"]);
	git(root, ["commit", "-m", "docs only"]);
	const head = git(root, ["rev-parse", "HEAD"]);
	const ghostMerge = "9c91b24b8ef0a3249a0c04eb10c732e7ef8761ce";
	const scope = resolveScopeFromGit(root, {
		eventName: "pull_request",
		baseSha: base,
		headSha: head,
		mergeSha: ghostMerge,
	});
	assert.equal(scope.scopeClass, "documentation");
	assert.equal(scope.target.sha, head);
});

test("documentation scope reports zero site work", () => {
	const scope = classifyEntries([{ status: "M", path: "docs/ci.md" }]);
	assert.equal(scope.scopeClass, "documentation");
	assert.deepEqual(scope.workCounts, {
		site_builds: 0,
		frozen_batches: 0,
		browser_runs: 0,
		package_qualification: 0,
	});
	assert.equal(scope.build_install_required, false);
});

test("workflow policy change forces qualifying scope", () => {
	const scope = classifyEntries([
		{ status: "M", path: ".github/workflows/build.yml" },
	]);
	assert.equal(scope.scopeClass, "qualifying");
	assert.equal(scope.qualification_required, true);
});

test("duplicate producer, missing receipt, cancellation and skipped dependency fail reporting", () => {
	const base = REQUIRED_CONTEXTS.map((name) => ({
		name,
		app: "15368",
		required: true,
		conclusion: "success",
		receipt: `${name}:ok`,
	}));
	const dup = validateProducerReport({
		producers: [...base, { ...base[0] }],
	});
	assert.ok(dup.some((e) => e.code === "duplicate_producer"));

	const missing = validateProducerReport({
		producers: base.map((p) => ({ ...p, receipt: "" })),
	});
	assert.ok(missing.every((e) => e.code === "missing_receipt"));

	const cancelled = validateProducerReport({
		producers: base.map((p, i) =>
			i === 0 ? { ...p, conclusion: "cancelled" } : p,
		),
	});
	assert.ok(cancelled.some((e) => e.code === "cancellation"));

	const skipped = validateProducerReport({
		producers: base.map((p, i) =>
			i === 1 ? { ...p, conclusion: "skipped" } : p,
		),
	});
	assert.ok(skipped.some((e) => e.code === "skipped_dependency"));

	const absent = validateProducerReport({ producers: base.slice(1) });
	assert.ok(absent.some((e) => e.code === "missing_producer"));
});

test("routine demo post selects routine_product class", () => {
	const scope = classifyEntries([
		{ status: "M", path: "src/content/posts/firefly.md" },
	]);
	assert.equal(scope.scopeClass, "routine_product");
	assert.equal(scope.workCounts.frozen_batches, 0);
	assert.equal(scope.workCounts.site_builds, 1);
});

test("reachable-history union retains reverted package edits as qualifying", (t) => {
	const { root, base } = initRepo(t);
	writeFileSync(join(root, "package.json"), '{"name":"base"}\n');
	git(root, ["add", "package.json"]);
	git(root, ["commit", "-m", "package"]);
	mkdirSync(join(root, "docs"), { recursive: true });
	writeFileSync(join(root, "docs/reverted.md"), "docs only\n");
	git(root, ["add", "docs/reverted.md"]);
	git(root, ["commit", "-m", "docs on branch"]);
	const branchTip = git(root, ["rev-parse", "HEAD"]);
	git(root, ["checkout", "dev"]);
	git(root, ["reset", "--hard", base]);
	writeFileSync(join(root, "package.json"), '{"name":"changed"}\n');
	git(root, ["add", "package.json"]);
	git(root, ["commit", "-m", "package edit on dev"]);
	writeFileSync(join(root, "package.json"), '{"name":"base"}\n');
	git(root, ["add", "package.json"]);
	git(root, ["commit", "-m", "revert package on dev"]);
	git(root, ["merge", "--no-ff", branchTip, "-m", "merge"]);
	const after = git(root, ["rev-parse", "HEAD"]);
	const ranges = rangesForPush(root, { before: base, after });
	assert.ok(
		ranges.some((range) => range.startsWith(`${base}..`)),
		"expected base-to-tip push range",
	);
	const records = changedRecordsForRanges(root, ranges);
	assert.ok(
		records.some((record) => record.path === "package.json"),
		"reachable-history union must retain package.json",
	);
	const scope = classifyRecords(records, root);
	assert.equal(scope.scopeClass, "qualifying");
	assert.ok(scope.paths.includes("package.json"));
	assert.ok(scope.paths.includes("docs/reverted.md"));
});

test("per-edge prose classification keeps qualifying when merge-base edit is neutral", (t) => {
	const { root, base } = initRepo(t);
	mkdirSync(join(root, "docs"), { recursive: true });
	writeFileSync(join(root, "docs/a.md"), "plain prose\n");
	git(root, ["add", "docs/a.md"]);
	git(root, ["commit", "-m", "docs doc"]);
	const branch = git(root, ["rev-parse", "HEAD"]);
	git(root, ["checkout", "dev"]);
	git(root, ["reset", "--hard", base]);
	writeFileSync(join(root, "package.json"), '{"name":"touch"}\n');
	git(root, ["add", "package.json"]);
	git(root, ["commit", "-m", "package"]);
	const devTip = git(root, ["rev-parse", "HEAD"]);
	git(root, ["merge", "--no-ff", branch, "-m", "merge"]);
	const merge = git(root, ["rev-parse", "HEAD"]);
	const records = changedRecordsForRanges(root, [
		`${base}..${merge}`,
		`${devTip}..${merge}`,
	]);
	const scope = classifyRecords(records, root);
	assert.equal(scope.scopeClass, "qualifying");
	const docRecord = records.find(
		(record) => record.path === "docs/a.md" && record.oldCommit === base,
	);
	assert.ok(docRecord, "expected edge-specific docs/a.md record");
});

test("classifyRecords keeps later modification after earlier deletion", () => {
	const root = "/tmp";
	const records = [
		{
			path: "package.json",
			status: "D",
			oldCommit: "a",
			newCommit: "b",
			range: "a..b",
		},
		{
			path: "package.json",
			status: "M",
			oldCommit: "c",
			newCommit: "d",
			range: "c..d",
		},
	];
	const scope = classifyRecords(records, root);
	assert.equal(scope.scopeClass, "qualifying");
});
