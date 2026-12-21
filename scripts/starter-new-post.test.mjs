import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const starter = join(root, "starter");
const scaffoldName = "starter-new-post-test-scaffold";
const scaffoldPath = join(starter, "content/posts", `${scaffoldName}.md`);

test("starter new-post module matches theme run module (safe-path import only)", () => {
	const themeRun = readFileSync(
		join(root, "scripts/lib/new-post-run.mjs"),
		"utf8",
	);
	const starterRun = readFileSync(
		join(starter, "scripts/lib/new-post-run.mjs"),
		"utf8",
	);
	assert.equal(
		themeRun.replace('from "./safe-path.ts"', 'from "./safe-path.mjs"'),
		starterRun,
	);
});

test("starter npm run new-post creates content/posts scaffold", async () => {
	if (existsSync(scaffoldPath)) rmSync(scaffoldPath);
	const prevCwd = process.cwd();
	const { runNewPostFromArgv } = await import(
		pathToFileURL(join(starter, "scripts/lib/new-post-run.mjs")).href
	);
	process.chdir(starter);
	try {
		runNewPostFromArgv({
			postsRelDir: "./content/posts/",
			postsLabel: "content/posts",
			argv: [scaffoldName],
			usageCommand: "npm run new-post -- <name>",
		});
	} finally {
		process.chdir(prevCwd);
	}
	assert.ok(existsSync(scaffoldPath));
	const body = readFileSync(scaffoldPath, "utf8");
	assert.match(body, /^---\ntitle: "starter-new-post-test-scaffold"/);
	assert.match(body, /\nid: /);
	assert.match(body, /\nslug: /);
	unlinkSync(scaffoldPath);
});
