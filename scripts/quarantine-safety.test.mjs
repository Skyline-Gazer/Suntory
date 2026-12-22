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
import { spawnSync } from "node:child_process";
import {
	copyFileSync,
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
	const scriptsLibDir = path.join(scriptsDir, "lib");
	mkdirSync(scriptsLibDir, { recursive: true });
	copyFileSync(
		path.join(repoRoot, "scripts", "lib", "safe-path.ts"),
		path.join(scriptsLibDir, "safe-path.ts"),
	);
	copyFileSync(
		path.join(repoRoot, "scripts", "quarantine-bad-posts.mjs"),
		path.join(scriptsDir, "quarantine-bad-posts.mjs"),
	);
	// safe-path.ts re-exports the canonical module from src/lib.
	const srcLibDir = path.join(root, "src", "lib");
	mkdirSync(srcLibDir, { recursive: true });
	copyFileSync(
		path.join(repoRoot, "src", "lib", "safe-path.canonical.mjs"),
		path.join(srcLibDir, "safe-path.canonical.mjs"),
	);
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
	// Exercise the script's actual quarantine path, not just the helper: plant
	// a pre-existing quarantine copy so the escape attempt would overwrite
	// evidence if containment were bypassed, then drive the real script.
	const { root, postsDir, quarantineDir } = makeScenario("escape-refusal");

	const externalDir = path.join(root, "outside");
	mkdirSync(externalDir, { recursive: true });
	const externalFile = writeLegacyPost(externalDir, "evil.md");

	// An in-root symlink to the external file: containment-aware walk() skips
	// it; if containment were ever bypassed, the move would copy/mutate data
	// outside the posts root.
	symlinkSync(externalFile, path.join(postsDir, "escape-attempt.md"));

	// Pre-existing quarantine evidence that must never be overwritten.
	mkdirSync(path.join(quarantineDir), { recursive: true });
	writeFileSync(path.join(quarantineDir, "existing.md"), "prior evidence");

	const stdout = runQuarantine(root);

	assert.equal(existsSync(externalFile), true, "external file must survive");
	assert.equal(
		readFileSync(externalFile, "utf8").includes("password:"),
		true,
		"external content must be unmodified",
	);
	// Prior quarantine evidence untouched (no overwrite path executed).
	assert.equal(
		readFileSync(path.join(quarantineDir, "existing.md"), "utf8"),
		"prior evidence",
		"prior evidence must survive",
	);
	assert.equal(
		existsSync(path.join(quarantineDir, "escape-attempt.md")),
		false,
		"symlinked external file must not be quarantined",
	);
	assert.match(stdout, /Skipped symlink|FAIL-CLOSED/);
	rmSync(root, { recursive: true, force: true });
});

test("quarantine refuses to overwrite existing quarantine copies (evidence preservation)", () => {
	const { root, postsDir, quarantineDir } = makeScenario("no-overwrite");

	// Legacy post inside posts root + pre-existing same-name quarantine copy.
	writeLegacyPost(postsDir);
	mkdirSync(quarantineDir, { recursive: true });
	writeFileSync(
		path.join(quarantineDir, "secret-post.md"),
		"---\ntitle: prior run\n---\n",
	);

	const stdout = runQuarantine(root);

	// The source stays in place (refused), the old copy is intact.
	assert.equal(
		existsSync(path.join(postsDir, "secret-post.md")),
		true,
		"source must remain when quarantine refuses to overwrite",
	);
	assert.equal(
		readFileSync(path.join(quarantineDir, "secret-post.md"), "utf8"),
		"---\ntitle: prior run\n---\n",
		"prior evidence must not be replaced",
	);
	assert.match(stdout, /refusing to overwrite evidence/);
	rmSync(root, { recursive: true, force: true });
});

test("malformed frontmatter post is quarantined, not silently skipped", () => {
	// Devin review finding (PR #111): a post whose frontmatter fails YAML
	// parsing must not escape quarantine because main()'s own parse throws.
	// main() falls through to hasMissingImage(), which re-parses and returns
	// true on parse failure — this test pins that fail-closed path.
	const { root, postsDir, quarantineDir } = makeScenario("malformed");

	writeFileSync(
		path.join(postsDir, "broken.md"),
		[
			"---",
			"title: broken",
			"published: 2026-01-01",
			"tags: [unclosed",
			'description: "unterminated string',
			"---",
			"",
			"body",
			"",
		].join("\n"),
	);
	writeFileSync(
		path.join(postsDir, "normal.md"),
		"---\ntitle: normal\npublished: 2026-01-01\n---\n\nnormal\n",
	);

	const stdout = runQuarantine(root);

	assert.equal(
		existsSync(path.join(postsDir, "broken.md")),
		false,
		"malformed post must be moved out of posts root",
	);
	assert.match(
		readdirSync(quarantineDir, { recursive: true }).join("\n"),
		/broken\.md/,
	);
	assert.equal(existsSync(path.join(postsDir, "normal.md")), true);
	assert.match(stdout, /frontmatter parse failed, quarantining/);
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
