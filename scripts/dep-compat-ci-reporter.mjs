// P-15 machine-readable node:test reporter for WP-L5-DEP-COMPAT.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

function sha256(bytes) {
	return createHash("sha256").update(bytes).digest("hex");
}

function contextRecord() {
	const directory =
		process.env.DEP_COMPAT_P15_DIR ||
		(process.env.RUNNER_TEMP
			? join(process.env.RUNNER_TEMP, "dep-compat-p15")
			: null);
	if (!directory) throw new Error("P15_REPORTER_CONTEXT_MISSING");
	const bytes = readFileSync(join(directory, "context.json"));
	const expected = process.env.DEP_COMPAT_P15_CONTEXT_SHA256;
	if (!/^[0-9a-f]{64}$/.test(expected ?? "") || sha256(bytes) !== expected) {
		throw new Error("P15_REPORTER_CONTEXT_BINDING_INVALID");
	}
	const value = JSON.parse(bytes.toString("utf8"));
	if (
		value?.schema !== "suntory.dep-compat.p15-context.v1" ||
		!/^[0-9a-f]{32}$/.test(value.nonce ?? "")
	) {
		throw new Error("P15_REPORTER_CONTEXT_INVALID");
	}
	return { nonce: value.nonce, context_sha256: expected };
}

function relativeFile(file, workspace) {
	if (typeof file !== "string" || !file) return null;
	const normalized = relative(workspace, resolve(workspace, file)).replaceAll(
		"\\",
		"/",
	);
	return normalized.startsWith("../") ? "<OUTSIDE_WORKSPACE>" : normalized;
}

function gitState(repoRoot) {
	const commit = spawnSync("git", ["rev-parse", "HEAD"], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	const tree = spawnSync("git", ["rev-parse", "HEAD^{tree}"], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	if (
		commit.status !== 0 ||
		tree.status !== 0 ||
		!/^[0-9a-f]{40}$/.test(commit.stdout.trim()) ||
		!/^[0-9a-f]{40}$/.test(tree.stdout.trim())
	) {
		throw new Error("P15_REPORTER_GIT_STATE_UNAVAILABLE");
	}
	return { commit: commit.stdout.trim(), tree: tree.stdout.trim() };
}

function eventLine(context, type, data) {
	return `${JSON.stringify({ type, ...context, data })}\n`;
}

export default async function* p15Reporter(source) {
	const context = contextRecord();
	const workspace = resolve(
		process.env.DEP_COMPAT_P15_WORKSPACE ||
			process.env.GITHUB_WORKSPACE ||
			process.cwd(),
	);
	yield eventLine(context, "p15:execution", gitState(workspace));
	for await (const event of source) {
		const data = event.data ?? {};
		if (event.type === "test:pass" || event.type === "test:fail") {
			yield eventLine(context, event.type, {
				name: data.name ?? null,
				file: relativeFile(data.file, workspace),
				skip: Boolean(data.skip),
				todo: Boolean(data.todo),
			});
		} else if (event.type === "test:plan") {
			yield eventLine(context, "test:plan", { count: data.count ?? null });
		} else if (event.type === "test:summary") {
			yield eventLine(context, "test:summary", {
				success: Boolean(data.success),
				counts: {
					tests: data.counts?.tests ?? null,
					passed: data.counts?.passed ?? null,
					failed: data.counts?.failed ?? null,
					cancelled: data.counts?.cancelled ?? null,
					skipped: data.counts?.skipped ?? null,
					todo: data.counts?.todo ?? null,
					topLevel: data.counts?.topLevel ?? null,
					suites: data.counts?.suites ?? null,
				},
			});
		}
	}
}
