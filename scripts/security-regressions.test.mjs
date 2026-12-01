import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
	isSafeRelativePath,
	resolveCoverPath,
	resolveWithinRoot,
} from "./lib/safe-path.ts";

const root = path.resolve(import.meta.dirname, "..");
const coverRoot = path.join(root, "public", "vndb-covers");
const postsRoot = path.join(root, "src", "content", "posts");

function walk(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name);
		return entry.isDirectory() ? walk(full) : [full];
	});
}

test("SEC-R11-02: VNDB cover ids cannot escape the cover directory", () => {
	for (const id of [
		"../../R11-PWN",
		"..",
		"../escape",
		"/etc/passwd",
		"a/b",
		"a\\b",
		"a.b",
		"",
		"x".repeat(65),
	]) {
		assert.equal(resolveCoverPath(coverRoot, id), null, `accepted ${id}`);
	}
	for (const id of ["v123", "u1", "abc_DEF-9"]) {
		assert.equal(
			resolveCoverPath(coverRoot, id),
			path.join(coverRoot, `${id}.webp`),
		);
	}
});

test("argv filter rejects traversal, absolute and Windows paths", () => {
	for (const bad of ["../x", "/abs/x", "C:\\x", "a\\b", "a\0b", ""]) {
		assert.equal(isSafeRelativePath(bad), false, `accepted ${bad}`);
	}
	for (const good of ["hello", "2024/hello", "中文标题"]) {
		assert.equal(isSafeRelativePath(good), true, `rejected ${good}`);
	}
});

test("containment rejects escaping relative paths", () => {
	assert.equal(resolveWithinRoot(postsRoot, "../escape.md"), null);
	assert.equal(resolveWithinRoot(postsRoot, "a/../../escape.md"), null);
	assert.equal(
		resolveWithinRoot(postsRoot, path.join(root, "escape.md")),
		null,
	);
	assert.equal(
		resolveWithinRoot(postsRoot, "2024/hello.md"),
		path.join(postsRoot, "2024", "hello.md"),
	);
});

test("SEC-R11-04: new-post rejects traversal and keeps nested paths", () => {
	const escaped = path.join(root, "src", "content", "R11-ESCAPE.md");
	const name = `__security-regression-${process.pid}`;
	const nested = path.join(postsRoot, "__security-regression", `${name}.md`);
	const nestedDir = path.dirname(nested);
	rmSync(escaped, { force: true });
	rmSync(nestedDir, { recursive: true, force: true });
	try {
		const blocked = spawnSync(
			process.execPath,
			[path.join(root, "scripts", "new-post.js"), "../R11-ESCAPE"],
			{ cwd: root, encoding: "utf8" },
		);
		assert.notEqual(blocked.status, 0);
		assert.equal(existsSync(escaped), false);

		const allowed = spawnSync(
			process.execPath,
			[
				path.join(root, "scripts", "new-post.js"),
				`__security-regression/${name}`,
			],
			{ cwd: root, encoding: "utf8" },
		);
		assert.equal(allowed.status, 0, allowed.stderr);
		assert.equal(existsSync(nested), true);
	} finally {
		rmSync(escaped, { force: true });
		rmSync(nestedDir, { recursive: true, force: true });
	}
});

test("SEC-R11-12: package is marked private", () => {
	const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
	assert.equal(pkg.private, true);
});

test("OD-01: no importable server-config virtual module", () => {
	const config = readFileSync(path.join(root, "astro.config.mjs"), "utf8");
	assert.doesNotMatch(
		config,
		/virtual\s*:\s*["'][^"']*(?:config|secret|server)[^"']*["']/i,
	);
});

test("OD-01: client source only reads public or builtin env keys", () => {
	const allowed = new Set(["DEV", "PROD", "BASE_URL", "SITE", "SSR"]);
	const offenders = [];
	for (const file of walk(path.join(root, "src"))) {
		if (!/\.(astro|svelte|ts|js|mjs)$/.test(file)) continue;
		const text = readFileSync(file, "utf8");
		for (const match of text.matchAll(
			/import\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)/g,
		)) {
			const key = match[1];
			if (!key.startsWith("PUBLIC_") && !allowed.has(key)) {
				offenders.push(`${path.relative(root, file)}: ${key}`);
			}
		}
	}
	assert.deepEqual(offenders, []);
});
