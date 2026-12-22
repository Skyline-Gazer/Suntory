// Issue #8 Option A — starter and scripts safe-path must match shipped canonical.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(fileURLToPath(import.meta.url), "..", "..");
const canonicalPath = join(repoRoot, "src/lib/safe-path.canonical.mjs");
const starterPath = join(repoRoot, "starter/scripts/lib/safe-path.mjs");

function sha256File(path) {
	return createHash("sha256").update(readFileSync(path)).digest("hex");
}

test("canonical safe-path is byte-identical in starter distribution", () => {
	assert.equal(sha256File(canonicalPath), sha256File(starterPath));
});

test("canonical safe-path has TypeScript declarations for wrapper imports", () => {
	const declPath = join(repoRoot, "src/lib/safe-path.canonical.d.mts");
	const decl = readFileSync(declPath, "utf8");
	assert.match(decl, /export function resolveWorkspacePath/);
	assert.match(decl, /export function isSafeRelativePath/);
});

test("canonical exports resolveCoverPath with the same containment rules", async () => {
	const { resolveCoverPath } = await import(pathToFileURL(canonicalPath).href);
	const starter = await import(pathToFileURL(starterPath).href);
	assert.equal(typeof resolveCoverPath, "function");
	assert.equal(typeof starter.resolveCoverPath, "function");
	for (const id of ["../x", "", "a/b"]) {
		assert.equal(resolveCoverPath("public/vndb-covers", id, repoRoot), null);
		assert.equal(
			starter.resolveCoverPath("public/vndb-covers", id, repoRoot),
			null,
		);
	}
});
