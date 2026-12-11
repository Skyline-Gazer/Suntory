#!/usr/bin/env node
/**
 * Fail-closed workspace binding checks for dispatch preflight.
 * Exit codes are stable named failures (not generic non-zero only).
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const EXIT = {
	OK: 0,
	BINDING_RECORD_MISSING: 10,
	REPOSITORY_IDENTITY_MISMATCH: 11,
	WORKTREE_PATH_NOT_ALLOWED: 12,
	PRODUCT_DEV_SHA_DRIFT: 13,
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

const { binding, worktree } = parseArgs(process.argv);
const bindingPath =
	binding ??
	process.env.SUNTORY_WORKSPACE_BINDING ??
	(process.env.SUNTORY_CONTINUITY_ROOT
		? resolve(
				process.env.SUNTORY_CONTINUITY_ROOT,
				"workspace-binding/workspace-binding.v1.json",
			)
		: null);

if (!bindingPath) {
	fail(
		EXIT.BINDING_RECORD_MISSING,
		"BINDING_RECORD_MISSING",
		"Set --binding, SUNTORY_WORKSPACE_BINDING, or SUNTORY_CONTINUITY_ROOT",
	);
}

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

const originUrl = execFileSync(
	"git",
	["-C", worktree, "remote", "get-url", "origin"],
	{ encoding: "utf8" },
).trim();
const normalized = (u) => u.replace(/\.git$/, "");
if (normalized(originUrl) !== normalized(record.repository.remotes.fetch)) {
	fail(
		EXIT.REPOSITORY_IDENTITY_MISMATCH,
		"REPOSITORY_IDENTITY_MISMATCH",
		`origin=${originUrl} expected=${record.repository.remotes.fetch}`,
	);
}

const allowed = record.allowed_worktree_roots ?? [];
const okPath = allowed.some((root) => worktree === root || worktree.startsWith(`${root}/`));
if (!okPath) {
	fail(
		EXIT.WORKTREE_PATH_NOT_ALLOWED,
		"WORKTREE_PATH_NOT_ALLOWED",
		`worktree=${worktree}`,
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

console.log("CHECK_OK:workspace_binding");
process.exit(EXIT.OK);