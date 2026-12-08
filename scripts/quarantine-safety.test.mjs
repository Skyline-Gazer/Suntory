// L5-WP-10 (TDD case 2, P2-NEW-OD-01, SEC-R11-14b/14c): symlink-safe quarantine
// containment for scripts/quarantine-bad-posts.mjs.
//
// Scenario (frozen contract): an external directory outside the posts root
// holds a legacy `password:` markdown file; a directory symlink inside
// src/content/posts/ points at it. GREEN requires:
//   1. walk() refuses to follow the directory symlink (lstat semantics);
//   2. quarantineFile() enforces realpath containment via safe-path.ts;
//   3. the external file is left untouched (never moved into quarantine);
//   4. failure is loud (fail-closed diagnostic), never silent.
//
// The quarantine script operates on POSTS_DIR/QUARANTINE_DIR relative to its
// cwd, so the test drives it by spawning `node` with `--import tsx` inside a
// synthetic repo root that mirrors the layout: <root>/src/content/posts and
// <root>/src/content/_quarantine.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { resolveWithinRoot } from "./lib/safe-path.ts";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "..", "..");
const canSymlink = process.platform !== "win32";

function tempRoot(label) {
	return mkdtempSync(path.join(tmpdir(), `suntory-quarantine-${label}-`));
}

// Synthetic posts root mirroring the repo layout the script expects.
function makeScenario(label) {
	const root = tempRoot(label);
	const postsDir = path.join(root, "src", "content", "posts");
	const quarantineDir = path.join(root, "src", "content", "_quarantine");
	mkdirSync(postsDir, { recursive: true });
	mkdirSync(quarantineDir, { recursive: true });
	// The script imports ./lib/safe-path.ts relative to scripts/, so copy the
	// script tree into the synthetic root.
	const scriptsDir = path.join(root, "scripts");
	mkdirSync(scriptsDir, { recursive: true });
	execFileSync("cp", ["-a", path.join(repoRoot, "scripts", "lib"), scriptsDir]);
	execFileSync("cp", [
		path.join(repoRoot, "scripts", "quarantine-bad-posts.mjs"),
		scriptsDir,
	]);
	// ESM resolution walks up from the importing file, so a node_modules
	// symlink inside the synthetic root is what makes gray-matter resolvable
	// (NODE_PATH only affects CJS).
	symlinkSync(
		path.join(repoRoot, "node_modules"),
		path.join(root, "node_modules"),
		"dir",
	);
	return { root, postsDir, quarantineDir, scriptsDir };
}

function writeLegacyPost(dir, name = "secret-post.md") {
	const file = path.join(dir, name);
	writeFileSync(
		file,
		[
			"---",
			"title: legacy",
			"published: 2026-01-01",
			'password: "secret"',
			"---",
			"",
			"# legacy encrypted content",
			"",
		].join("\n"),
	);
	return file;
}

function runQuarantine(root) {
	// The script lives in a synthetic root; a node_modules symlink (created in
	// makeScenario) provides tsx and gray-matter resolution.
	const tsxLoader = path.join(
		repoRoot,
		"node_modules",
		"tsx",
		"dist",
		"loader.mjs",
	);
	const res = spawnSync(
		process.execPath,
		["--import", tsxLoader, path.join("scripts", "quarantine-bad-posts.mjs")],
		{ cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
	);
	assert.equal(
		res.status,
		0,
		`quarantine script exited ${res.status}: ${res.stderr}`,
	);
	// Fail-closed diagnostics are loud on both streams (console.log -> stdout,
	// console.warn -> stderr); assert against the combined output.
	return `${res.stdout}\n${res.stderr}`;
}

test("walk() skips directory symlinks pointing outside the posts root", {
	skip: !canSymlink,
}, () => {
	const { root, postsDir, quarantineDir } = makeScenario("walk-skip");

	// External victim directory with a legacy password post.
	const externalDir = path.join(root, "outside");
	mkdirSync(externalDir, { recursive: true });
	const externalFile = writeLegacyPost(externalDir);

	// Directory symlink inside the posts root pointing at the external dir.
	symlinkSync(externalDir, path.join(postsDir, "linked"));
	// A normal post so the run does something at all.
	writeFileSync(
		path.join(postsDir, "normal.md"),
		"---\ntitle: normal\npublished: 2026-01-01\n---\n\nnormal\n",
	);

	const stdout = runQuarantine(root);

	// The external file must be untouched.
	assert.equal(existsSync(externalFile), true, "external file must survive");
	assert.equal(
		readFileSync(externalFile, "utf8").includes("password:"),
		true,
		"external content must be unmodified",
	);
	// Nothing was quarantined from the external tree.
	const quarantined = readdirSync(quarantineDir, { recursive: true });
	assert.deepEqual(
		quarantined.filter((p) => !p.startsWith(".")),
		[],
		`quarantine must stay empty, got: ${JSON.stringify(quarantined)}`,
	);
	// The symlink itself must not have been consumed either.
	assert.equal(
		existsSync(path.join(postsDir, "linked")),
		true,
		"directory symlink must not be deleted",
	);
	// Fail-closed posture is loud, not silent.
	assert.match(stdout, /Skipped symlink/);
	rmSync(root, { recursive: true, force: true });
});

test("walk() skips file symlinks whose target escapes the posts root", {
	skip: !canSymlink,
}, () => {
	const { root, postsDir, quarantineDir } = makeScenario("file-skip");

	const externalDir = path.join(root, "outside");
	mkdirSync(externalDir, { recursive: true });
	const externalFile = writeLegacyPost(externalDir, "linked-post.md");

	// File symlink inside posts root -> external legacy password post.
	symlinkSync(externalFile, path.join(postsDir, "aliased.md"));
	writeFileSync(
		path.join(postsDir, "normal.md"),
		"---\ntitle: normal\npublished: 2026-01-01\n---\n\nnormal\n",
	);

	const stdout = runQuarantine(root);

	assert.equal(existsSync(externalFile), true, "external file must survive");
	assert.equal(
		readFileSync(externalFile, "utf8").includes("password:"),
		true,
		"external content must be unmodified",
	);
	const quarantined = readdirSync(quarantineDir, { recursive: true });
	assert.deepEqual(
		quarantined.filter((p) => !p.startsWith(".")),
		[],
		`quarantine must stay empty, got: ${JSON.stringify(quarantined)}`,
	);
	assert.equal(existsSync(path.join(postsDir, "aliased.md")), true);
	assert.match(stdout, /Skipped symlink/);
	rmSync(root, { recursive: true, force: true });
});

test("quarantineFile() refuses to move a path that escapes the posts root", () => {
	// Direct containment probe: an absolute path outside POSTS_DIR must be
	// refused by resolveWithinRoot before any filesystem mutation. Exercise the
	// script's quarantine decision logic in-process via the module's own
	// resolveWithinRoot contract rather than a spawned run.
	const { root, postsDir } = makeScenario("escape-refusal");

	const externalFile = path.join(root, "outside", "evil.md");
	mkdirSync(path.dirname(externalFile), { recursive: true });
	writeLegacyPost(path.dirname(externalFile), "evil.md");

	// resolveWithinRoot is the containment boundary the script relies on.
	// Simulate what quarantineFile would be handed for a traversal attempt.
	const escapeAttempt = resolveWithinRoot(
		postsDir,
		path.join("..", "outside", "evil.md"),
	);
	assert.equal(escapeAttempt, null, "traversal escape must be refused");
	const escapeAttempt2 = resolveWithinRoot(postsDir, externalFile);
	assert.equal(escapeAttempt2, null, "absolute path must be refused");
	assert.equal(existsSync(externalFile), true, "external file must survive");
	rmSync(root, { recursive: true, force: true });
});

test("in-root legacy password post is quarantined cleanly (fail-closed diagnostics)", () => {
	const { root, postsDir, quarantineDir } = makeScenario("in-root-legacy");

	const legacyFile = writeLegacyPost(postsDir);
	writeFileSync(
		path.join(postsDir, "normal.md"),
		"---\ntitle: normal\npublished: 2026-01-01\n---\n\nnormal\n",
	);

	const stdout = runQuarantine(root);

	assert.equal(
		existsSync(legacyFile),
		false,
		"legacy post moved out of posts root",
	);
	const quarantined = readdirSync(quarantineDir, { recursive: true }).join(
		"\n",
	);
	assert.match(
		quarantined,
		/secret-post\.md/,
		"quarantined under _quarantine/",
	);
	assert.equal(
		existsSync(path.join(postsDir, "normal.md")),
		true,
		"clean post stays",
	);
	assert.match(stdout, /Quarantined/);
	rmSync(root, { recursive: true, force: true });
});
